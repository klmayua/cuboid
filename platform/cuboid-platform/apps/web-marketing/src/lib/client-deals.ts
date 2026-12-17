import type { DealRecord } from './engine/types';

const STORAGE_KEY = 'cuboid_os_deals_v2';

export function loadClientDeals(): DealRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DealRecord[]) : [];
  } catch {
    return [];
  }
}

export function upsertClientDeal(deal: DealRecord): DealRecord[] {
  if (typeof window === 'undefined') return [deal];
  const existing = loadClientDeals();
  const next = [deal, ...existing.filter((d) => d.id !== deal.id)].slice(0, 30);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function getClientDeal(id: string): DealRecord | null {
  return loadClientDeals().find((d) => d.id === id) ?? null;
}

export function mergeDeals(serverDeals: DealRecord[], clientDeals?: DealRecord[]): DealRecord[] {
  const local = clientDeals ?? loadClientDeals();
  const map = new Map<string, DealRecord>();
  for (const d of serverDeals) {
    map.set(d.id, d);
  }
  for (const d of local) {
    const existing = map.get(d.id);
    if (!existing) {
      map.set(d.id, d);
    } else {
      // Keep whichever version has more progress (tranches / events / completedAt)
      const localScore =
        (d.completedAt ? 100 : 0) + (d.tranches?.length ?? 0) * 10 + (d.events?.length ?? 0);
      const serverScore =
        (existing.completedAt ? 100 : 0) +
        (existing.tranches?.length ?? 0) * 10 +
        (existing.events?.length ?? 0);
      if (localScore >= serverScore) {
        map.set(d.id, d);
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
