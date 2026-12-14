import { PrismaClient, MarketRegion, UserRole, OrgType } from '@prisma/client';

const prisma = new PrismaClient();

const PAIRS = [
  { base: 'USD', quote: 'NGN', symbol: 'USD_NGN' },
  { base: 'GBP', quote: 'NGN', symbol: 'GBP_NGN' },
  { base: 'EUR', quote: 'NGN', symbol: 'EUR_NGN' },
  { base: 'CAD', quote: 'NGN', symbol: 'CAD_NGN' },
  { base: 'AED', quote: 'NGN', symbol: 'AED_NGN' },
];

async function seed() {
  console.log('Seeding CUBOID Nigerian FX database...');

  for (const pair of PAIRS) {
    await prisma.currencyPair.upsert({
      where: { symbol: pair.symbol },
      update: {},
      create: {
        baseCurrency: pair.base,
        quoteCurrency: pair.quote,
        symbol: pair.symbol,
        isActive: true,
      },
    });
  }

  const rootOrg = await prisma.organization.upsert({
    where: { slug: 'cuboid-system' },
    update: {},
    create: {
      id: '11111111-1111-4111-8111-111111111101',
      name: 'Ikeja FX Broker Desk',
      slug: 'cuboid-system',
      type: OrgType.BROKER,
      country: 'NG',
      city: 'Lagos',
      verificationStatus: 'APPROVED',
    },
  });

  await prisma.organization.upsert({
    where: { slug: 'abbuffx-bdc-lagos' },
    update: {},
    create: {
      id: '11111111-1111-4111-8111-111111111102',
      name: 'Abbufx BDC Ltd (CBN Tier 2)',
      slug: 'abbuffx-bdc-lagos',
      type: OrgType.BDC,
      country: 'NG',
      city: 'Lagos',
      verificationStatus: 'APPROVED',
      trustScore: 96,
    },
  });

  await prisma.organization.upsert({
    where: { slug: 'trurate-global-tier1' },
    update: {},
    create: {
      id: '11111111-1111-4111-8111-111111111103',
      name: 'Trurate Global BDC Ltd (CBN Tier 1)',
      slug: 'trurate-global-tier1',
      type: OrgType.BDC,
      country: 'NG',
      city: 'Lagos',
      verificationStatus: 'APPROVED',
      trustScore: 98,
    },
  });

  await prisma.rateSource.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      organizationId: rootOrg.id,
      type: 'PLATFORM',
      label: 'CUBOID Nigeria Aggregate',
      trustWeight: 1.0,
      active: true,
    },
  });

  const pairs = await prisma.currencyPair.findMany();
  const sampleRates: Record<string, { buy: number; sell: number; spread: number }> = {
    USD_NGN: { buy: 1514.0, sell: 1528.0, spread: 14.0 },
    GBP_NGN: { buy: 1922.0, sell: 1942.0, spread: 20.0 },
    EUR_NGN: { buy: 1605.0, sell: 1622.0, spread: 17.0 },
    CAD_NGN: { buy: 1082.0, sell: 1098.0, spread: 16.0 },
    AED_NGN: { buy: 412.0, sell: 418.0, spread: 6.0 },
  };

  for (const p of pairs) {
    const rate = sampleRates[p.symbol] ?? { buy: 1514.0, sell: 1528.0, spread: 14.0 };
    await prisma.fxRate.create({
      data: {
        organizationId: rootOrg.id,
        pairId: p.id,
        region: MarketRegion.LAGOS,
        buyRate: rate.buy,
        sellRate: rate.sell,
        spread: rate.spread,
        sourceId: '00000000-0000-0000-0000-000000000001',
      },
    });
  }

  console.log('Seed complete for Nigerian BDC & Broker network.');
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
