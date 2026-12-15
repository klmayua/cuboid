'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Phone,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Briefcase,
  Building2,
  Landmark,
  Wallet,
  Download,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import { DEMO_PERSONAS, NIGERIAN_STATES } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, UserRole } from '@/lib/engine/types';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';

const ROLE_ICON: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  BROKER: Briefcase,
  BDC_OPERATOR: Building2,
  TREASURY: Landmark,
  USER: Wallet,
  ADMIN: ShieldCheck,
};

export default function SignInPage() {
  const router = useRouter();
  const { switchPersona, setAuthenticatedUser, isInstalled, openInstallModal } = useCuboidOs();

  const [phone, setPhone] = useState('0803 555 0101');
  const [role, setRole] = useState<UserRole>('BROKER');
  const [state, setState] = useState<string>('Lagos');
  const [otp, setOtp] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [devPreview, setDevPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingPersonaId, setLoadingPersonaId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', phone }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.message || 'Unable to send OTP');
        return;
      }
      setChallengeToken(json.data.challengeToken);
      if (json.data.devOtpPreview) {
        setDevPreview(json.data.devOtpPreview);
        setOtp(json.data.devOtpPreview);
      }
    } catch {
      setError('Network error sending OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!challengeToken) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', phone, otp, challengeToken, role, state }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.message || 'OTP verification failed');
        return;
      }
      setAuthenticatedUser(json.data.user);
      router.push(json.data.user.redirectTo || '/app/trade');
    } catch {
      setError('Network error verifying OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleInstantPersona(persona: DemoPersona) {
    setLoadingPersonaId(persona.id);
    try {
      const dest = await switchPersona(persona);
      router.push(dest);
    } finally {
      setLoadingPersonaId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#05070D] text-[#F5F8FF] px-5 py-12 lg:py-20 flex flex-col items-center justify-center">
      <div className="w-full max-w-5xl space-y-10">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <Link href="/" className="inline-flex items-center gap-3">
              <CuboidLogo width={44} height={44} />
              <span className="text-2xl font-bold tracking-tight text-white">CUBOID FX</span>
            </Link>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/35 text-[11px] font-mono text-[#5E8DFF]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Nigerian 2026 CBN-Licensed BDC &amp; Broker OS · PWA
          </div>
          <h1 className="text-2xl lg:text-4xl font-bold text-white tracking-tight">
            Launch Live Nigerian FX Workspace
          </h1>
          <p className="text-sm text-[#AAB7D1] max-w-xl mx-auto">
            Sign in with a Nigerian <span className="font-mono text-white">+234</span> mobile OTP or tap any pilot persona below for instant full-stack access.
          </p>
        </div>

        {/* 5 Instant Pilot Role Cards (Primary Fast Entry) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#5E8DFF]">
              1-Tap Pilot Personas (Full Interactive Backend)
            </h2>
            {!isInstalled && (
              <button
                type="button"
                onClick={openInstallModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/40 text-xs font-medium text-[#5E8DFF] hover:text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {DEMO_PERSONAS.map((persona) => {
              const Icon = ROLE_ICON[persona.role];
              const isBusy = loadingPersonaId === persona.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  disabled={loadingPersonaId !== null}
                  onClick={() => handleInstantPersona(persona)}
                  className="flex flex-col items-start text-left p-4 rounded-[22px] min-h-[164px] bg-[#0B1020] border border-white/[0.10] hover:border-[#5E8DFF]/60 hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  <div className="flex items-center justify-between w-full mb-3">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${persona.accent}20`, color: persona.accent }}
                    >
                      {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-[#AAB7D1]">
                      Rung {persona.complianceRung}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-white">{persona.title}</span>
                  <span className="text-[11px] text-[#AAB7D1] mt-1 leading-snug">
                    {persona.description}
                  </span>
                  <span className="mt-auto pt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5E8DFF]">
                    Enter Workspace <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* +234 Phone OTP Card */}
        <section className="max-w-lg mx-auto w-full p-5 lg:p-6 rounded-[26px] bg-[#0B1020] border border-white/[0.10] space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5E8DFF]/15 border border-[#5E8DFF]/30 flex items-center justify-center">
              <Phone className="w-4 h-4 text-[#5E8DFF]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Nigerian +234 Mobile OTP Sign-In</h2>
              <p className="text-xs text-[#7183A6]">HMAC-signed challenge · Termii SMS ready</p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#F31260]/10 border border-[#F31260]/30 text-xs text-[#F31260] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!challengeToken ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-[#AAB7D1] block mb-1">Phone (+234)</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0803 555 0101"
                    required
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.14] text-sm font-mono text-white focus:outline-none focus:border-[#5E8DFF]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#AAB7D1] block mb-1">Operating State</span>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.14] text-sm text-white focus:outline-none focus:border-[#5E8DFF]"
                  >
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s} className="bg-[#0B1020]">
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs text-[#AAB7D1] block mb-1">Workspace Role</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.14] text-sm text-white focus:outline-none focus:border-[#5E8DFF]"
                >
                  {DEMO_PERSONAS.map((p) => (
                    <option key={p.id} value={p.role} className="bg-[#0B1020]">
                      {p.title} (Rung {p.complianceRung})
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Send 6-Digit OTP Code
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              {devPreview && (
                <div className="p-3 rounded-xl bg-[#17C964]/10 border border-[#17C964]/30 text-xs text-[#17C964] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Pilot SMS preview code: <strong className="font-mono">{devPreview}</strong>
                  </span>
                </div>
              )}

              <label className="block">
                <span className="text-xs text-[#AAB7D1] block mb-1">Enter 6-Digit Code</span>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="202604"
                  required
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#05070D] border border-[#5E8DFF]/50 text-lg font-mono tracking-[0.35em] text-center text-white focus:outline-none"
                />
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setChallengeToken(null)}
                  className="min-h-[46px] px-4 rounded-2xl bg-white/[0.06] text-xs text-[#AAB7D1] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="flex-1 min-h-[46px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Verify &amp; Enter OS
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
