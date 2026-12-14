import { shouldUseMockData } from '../../runtime/runtime-mode';

export interface MockRate {
  pairId: string;
  pair: string;
  symbol: string;
  cuboidBuy: number;
  cuboidSell: number;
  cuboidMidpoint: number;
  nfemRate: number;
  spread: number;
  confidence: number;
  liquidityScore: number;
  liquidityDepth: 'HIGH' | 'MEDIUM' | 'LOW';
  volatility: number;
  sourceCount: number;
  changePercent: number;
  trend: 'UP' | 'DOWN' | 'FLAT';
  region: string;
  updatedAt: string;
}

const BASE_RATES: Record<string, { pairId: string; buy: number; sell: number; nfem: number }> = {
  'USD/NGN': { pairId: 'aaaa1111-1111-4111-8111-111111111101', buy: 1514, sell: 1528, nfem: 1392 },
  'GBP/NGN': { pairId: 'aaaa1111-1111-4111-8111-111111111102', buy: 1922, sell: 1942, nfem: 1765 },
  'EUR/NGN': { pairId: 'aaaa1111-1111-4111-8111-111111111103', buy: 1605, sell: 1622, nfem: 1478 },
  'CAD/NGN': { pairId: 'aaaa1111-1111-4111-8111-111111111104', buy: 1082, sell: 1098, nfem: 992 },
  'AED/NGN': { pairId: 'aaaa1111-1111-4111-8111-111111111105', buy: 412, sell: 418, nfem: 379 },
};

const REGIONS = ['LAGOS', 'ABUJA', 'PORT_HARCOURT', 'KANO', 'INFLOW_BANK'];

function jitter(value: number, variancePercent = 0.15): number {
  const variance = value * (variancePercent / 100);
  const shift = Math.sin(Date.now() / 60000) * variance;
  return Math.round((value + shift) * 100) / 100;
}

function generateTrend(): { trend: 'UP' | 'DOWN' | 'FLAT'; changePercent: number } {
  const cycle = Math.sin(Date.now() / 300000);
  if (cycle > 0.3) return { trend: 'UP', changePercent: jitter(Math.abs(cycle) * 1.2, 5) };
  if (cycle < -0.3) return { trend: 'DOWN', changePercent: -jitter(Math.abs(cycle) * 1.2, 5) };
  return { trend: 'FLAT', changePercent: jitter(0.05, 10) };
}

export function getMockRates(): MockRate[] {
  return Object.entries(BASE_RATES).map(([pair, rates]) => {
    const buy = jitter(rates.buy);
    const sell = jitter(rates.sell);
    const nfemRate = jitter(rates.nfem, 0.08);
    const { trend, changePercent } = generateTrend();
    return {
      pairId: rates.pairId,
      pair,
      symbol: pair.replace('/', '_'),
      cuboidBuy: buy,
      cuboidSell: sell,
      cuboidMidpoint: Math.round(((buy + sell) / 2) * 100) / 100,
      nfemRate,
      spread: Math.round((sell - buy) * 100) / 100,
      confidence: Math.round(jitter(95, 2)),
      liquidityScore: Math.round(jitter(89, 3)),
      liquidityDepth: 'HIGH',
      volatility: Math.round(jitter(0.65, 10) * 100) / 100,
      sourceCount: Math.round(jitter(24, 5)),
      changePercent: Math.round(changePercent * 100) / 100,
      trend,
      region: REGIONS[0],
      updatedAt: new Date().toISOString(),
    };
  });
}

export function getMockRateSources() {
  return [
    { id: 'src_1', type: 'BANK', label: 'NFEM / EFEMS Reference (CBN)', trustWeight: 0.99, active: true, status: 'ACTIVE' },
    { id: 'src_2', type: 'BDC', label: 'Trurate Global BDC (Tier 1)', trustWeight: 0.96, active: true, status: 'ACTIVE' },
    { id: 'src_3', type: 'BDC', label: 'Dula Global BDC (Tier 1)', trustWeight: 0.96, active: true, status: 'ACTIVE' },
    { id: 'src_4', type: 'BDC', label: 'Abbufx BDC (Tier 2 Lagos)', trustWeight: 0.92, active: true, status: 'ACTIVE' },
    { id: 'src_5', type: 'BDC', label: 'Ascendant BDC (Tier 2 Abuja)', trustWeight: 0.91, active: true, status: 'ACTIVE' },
    { id: 'src_6', type: 'BDC', label: 'Bergpoint BDC (Tier 2 Kano)', trustWeight: 0.89, active: true, status: 'ACTIVE' },
  ];
}

export function getMockLiquidityDistribution() {
  return [
    { currency: 'USD', available: 1850000, reserved: 420000, total: 2270000, region: 'LAGOS' },
    { currency: 'GBP', available: 620000, reserved: 140000, total: 760000, region: 'LAGOS' },
    { currency: 'EUR', available: 780000, reserved: 185000, total: 965000, region: 'ABUJA' },
    { currency: 'AED', available: 950000, reserved: 120000, total: 1070000, region: 'KANO' },
    { currency: 'NGN', available: 950000000, reserved: 180000000, total: 1130000000, region: 'LAGOS' },
  ];
}

export function getMockMarketMetrics() {
  return {
    activePairs: 5,
    publishedRates: 5,
    avgConfidence: 94.8,
    avgLiquidity: 88.6,
    totalSources: 24,
  };
}

export { shouldUseMockData };
