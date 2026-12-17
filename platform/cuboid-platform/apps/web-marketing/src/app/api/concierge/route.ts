import { NextResponse } from 'next/server';
import { getLedger } from '@/lib/engine/store';
import { mergeDeals } from '@/lib/client-deals';
import {
  buildCuboidSystemPrompt,
  buildOfferCards,
  callOgamiClaude,
  extractFxDraftSlots,
  ogamiClaudeConfigured,
  parseCuboidReply,
  runCuboidFallbackEngine,
  type ConciergeDraft,
  type ConciergeOfferCard,
  type OgamiChatMessage,
} from '@/lib/ogami-ai';
import type { DealRecord } from '@/lib/engine/types';

export type { ConciergeDraft, ConciergeOfferCard };

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      draft?: ConciergeDraft;
      history?: OgamiChatMessage[];
      userName?: string;
      userRole?: string;
      userState?: string;
      complianceRung?: number;
      pagePath?: string;
      localTimePeriod?: string;
      clientDeals?: DealRecord[];
    };

    const raw = String(body.message || '').trim();
    if (!raw) {
      return NextResponse.json(
        { success: false, message: 'Message is required.' },
        { status: 400 }
      );
    }

    const ledger = getLedger();
    const mergedDeals = mergeDeals(
      ledger.deals,
      Array.isArray(body.clientDeals) ? body.clientDeals : []
    );

    const prevDraft: ConciergeDraft = { ...(body.draft || {}) };
    const extraction = extractFxDraftSlots(raw, prevDraft, ledger.rates);

    const aiContext = {
      userName: body.userName || 'Guest',
      userRole: body.userRole || 'USER',
      userState: body.userState || 'Lagos',
      complianceRung: body.complianceRung ?? 4,
      pagePath: body.pagePath || '/',
      localTimePeriod: body.localTimePeriod || 'day',
      draft: extraction.draft,
      rates: ledger.rates,
      deals: mergedDeals,
    };

    // Always compute the deterministic result first as both a slot/offer verifier and zero-downtime backstop
    const fallback = runCuboidFallbackEngine(raw, aiContext, extraction);

    // If OGAMI Claude API key is configured, run Claude deeply embedded with live Cuboid ledger context
    if (ogamiClaudeConfigured()) {
      try {
        const system = buildCuboidSystemPrompt(aiContext);
        const safeHistory: OgamiChatMessage[] = (Array.isArray(body.history) ? body.history : [])
          .filter(
            (m) =>
              m &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string' &&
              m.content.trim().length > 0
          )
          .slice(-16)
          .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));

        const engineReply = await callOgamiClaude(system, [
          ...safeHistory,
          { role: 'user', content: raw.slice(0, 1500) },
        ]);

        const parsed = parseCuboidReply(engineReply.text);

        // Merge any Claude-extracted draft updates with deterministic extraction
        let nextDraft: ConciergeDraft = { ...extraction.draft };
        if (parsed.action === 'RESET' || extraction.wantsReset) {
          nextDraft = {};
        } else if (parsed.draftPatch) {
          nextDraft = { ...nextDraft, ...parsed.draftPatch };
          if (extraction.wantsChangeAmount) delete nextDraft.amount;
          if (extraction.wantsChangeCurrency) delete nextDraft.currency;
          if (extraction.wantsChangeState) delete nextDraft.state;
          if (extraction.wantsChangePurpose) delete nextDraft.purposeCode;
        }

        const draftComplete = Boolean(
          nextDraft.side &&
            nextDraft.currency &&
            nextDraft.amount &&
            nextDraft.purposeCode &&
            nextDraft.state &&
            nextDraft.channel
        );

        let offers: ConciergeOfferCard[] | undefined;
        if (
          draftComplete &&
          (parsed.action === 'MATCH_OFFERS' || Boolean(fallback.offers)) &&
          parsed.action !== 'TRACK_DEALS' &&
          parsed.action !== 'SHOW_RATES' &&
          parsed.action !== 'RESET'
        ) {
          offers = buildOfferCards(
            {
              side: nextDraft.side!,
              currency: nextDraft.currency!,
              amount: nextDraft.amount!,
              purposeCode: nextDraft.purposeCode!,
              state: nextDraft.state!,
              channel: nextDraft.channel!,
            },
            ledger.rates
          );
        }

        const deals =
          parsed.action === 'TRACK_DEALS' || Boolean(fallback.deals)
            ? mergedDeals.slice(0, 4)
            : undefined;

        const paragraphs = parsed.text
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);

        return NextResponse.json({
          success: true,
          data: {
            replies: paragraphs.length > 0 ? paragraphs : fallback.replies,
            draft: nextDraft,
            offers,
            deals,
            chips:
              parsed.suggestions.length > 0
                ? parsed.suggestions
                : fallback.chips,
            escalated: Boolean(parsed.escalationReason),
            engine: 'ogami-claude',
            model: engineReply.model,
          },
        });
      } catch (err) {
        console.warn('[cuboid/concierge] Claude fallback engaged:', (err as Error).message);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        ...fallback,
        engine: 'ogami-desk',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: (err as Error).message },
      { status: 400 }
    );
  }
}
