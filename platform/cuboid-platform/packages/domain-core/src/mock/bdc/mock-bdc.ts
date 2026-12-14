export function getMockBdcDesks() {
  return [
    {
      id: 'desk_1',
      name: 'Victoria Island Flagship Desk',
      city: 'Lagos',
      state: 'Lagos',
      location: 'LAGOS',
      tier: 'TIER_2',
      cbnLicenseNo: 'CBN/BDC/T2/LG/0042',
      status: 'OPEN',
      activeDeals: 14,
      dailyVolume: 185000000,
      staffCount: 5,
      inventoryCount: 4,
    },
    {
      id: 'desk_2',
      name: 'Ikeja Allen Avenue Desk',
      city: 'Lagos',
      state: 'Lagos',
      location: 'LAGOS',
      tier: 'TIER_2',
      cbnLicenseNo: 'CBN/BDC/T2/LG/0042',
      status: 'OPEN',
      activeDeals: 19,
      dailyVolume: 242000000,
      staffCount: 6,
      inventoryCount: 5,
    },
    {
      id: 'desk_3',
      name: 'Wuse Zone 4 Desk',
      city: 'Abuja',
      state: 'FCT',
      location: 'ABUJA',
      tier: 'TIER_1',
      cbnLicenseNo: 'CBN/BDC/T1/HQ/0002',
      status: 'OPEN',
      activeDeals: 11,
      dailyVolume: 138000000,
      staffCount: 4,
      inventoryCount: 4,
    },
  ];
}

export function getMockBdcDeskStats() {
  return [
    { id: 'desk_1', name: 'Victoria Island Flagship Desk', city: 'Lagos', status: 'OPEN', activeDeals: 14, dailyVolume: 185000000 },
    { id: 'desk_2', name: 'Ikeja Allen Avenue Desk', city: 'Lagos', status: 'OPEN', activeDeals: 19, dailyVolume: 242000000 },
    { id: 'desk_3', name: 'Wuse Zone 4 Desk', city: 'Abuja', status: 'OPEN', activeDeals: 11, dailyVolume: 138000000 },
  ];
}

export function getMockBdcDailyStats() {
  return {
    totalDeals: 44,
    totalVolume: 565000000,
    pendingSettlements: 4,
    activeDesks: 3,
  };
}

export function getMockBdcInventory() {
  const now = Date.now();
  return [
    {
      id: 'inv_1',
      currency: 'USD',
      available: 320000,
      reserved: 85000,
      minimumThreshold: 50000,
      lowInventoryAlert: false,
      rate: 1524,
      channel: 'CASH',
      noteQuality: 'Mint $100 Bills',
      nfemAcquiredAt: new Date(now - 19 * 3600 * 1000).toISOString(),
      nfemExpiresAt: new Date(now + 5 * 3600 * 1000).toISOString(),
      deskId: 'desk_2',
      desk: { name: 'Ikeja Allen Avenue Desk', city: 'Lagos' },
    },
    {
      id: 'inv_2',
      currency: 'USD',
      available: 480000,
      reserved: 110000,
      minimumThreshold: 75000,
      lowInventoryAlert: false,
      rate: 1521,
      channel: 'WIRE_DOM',
      noteQuality: 'Domiciliary Wire',
      nfemAcquiredAt: new Date(now - 8 * 3600 * 1000).toISOString(),
      nfemExpiresAt: new Date(now + 16 * 3600 * 1000).toISOString(),
      deskId: 'desk_1',
      desk: { name: 'Victoria Island Flagship Desk', city: 'Lagos' },
    },
    {
      id: 'inv_3',
      currency: 'GBP',
      available: 95000,
      reserved: 22000,
      minimumThreshold: 25000,
      lowInventoryAlert: false,
      rate: 1938,
      channel: 'CASH',
      noteQuality: 'Polymer £50s',
      nfemAcquiredAt: new Date(now - 22.5 * 3600 * 1000).toISOString(),
      nfemExpiresAt: new Date(now + 1.5 * 3600 * 1000).toISOString(),
      deskId: 'desk_1',
      desk: { name: 'Victoria Island Flagship Desk', city: 'Lagos' },
    },
    {
      id: 'inv_4',
      currency: 'EUR',
      available: 42000,
      reserved: 15000,
      minimumThreshold: 50000,
      lowInventoryAlert: true,
      rate: 1618,
      channel: 'CASH',
      noteQuality: 'Mixed €100/€50',
      nfemAcquiredAt: new Date(now - 12 * 3600 * 1000).toISOString(),
      nfemExpiresAt: new Date(now + 12 * 3600 * 1000).toISOString(),
      deskId: 'desk_3',
      desk: { name: 'Wuse Zone 4 Desk', city: 'Abuja' },
    },
    {
      id: 'inv_5',
      currency: 'NGN',
      available: 420000000,
      reserved: 65000000,
      minimumThreshold: 50000000,
      lowInventoryAlert: false,
      rate: 1,
      channel: 'NIP_TRANSFER',
      noteQuality: 'Settlement Liquidity',
      nfemAcquiredAt: null,
      nfemExpiresAt: null,
      deskId: 'desk_2',
      desk: { name: 'Ikeja Allen Avenue Desk', city: 'Lagos' },
    },
  ];
}

export function getMockBdcSettlements() {
  return [
    { id: 'set_1', corridor: 'USD/NGN', amount: '75000', currency: 'USD', status: 'PENDING', fromDesk: 'Ikeja Allen Ave', toDesk: 'VI Flagship', deskId: 'desk_2', createdAt: new Date(Date.now() - 3600000).toISOString() },
    { id: 'set_2', corridor: 'GBP/NGN', amount: '40000', currency: 'GBP', status: 'PROCESSING', fromDesk: 'VI Flagship', toDesk: 'Wuse Zone 4', deskId: 'desk_1', createdAt: new Date(Date.now() - 7200000).toISOString() },
    { id: 'set_3', corridor: 'USD/NGN', amount: '120000', currency: 'USD', status: 'SETTLED', fromDesk: 'Wuse Zone 4', toDesk: 'Ikeja Allen Ave', deskId: 'desk_3', createdAt: new Date(Date.now() - 14400000).toISOString() },
    { id: 'set_4', corridor: 'EUR/NGN', amount: '25000', currency: 'EUR', status: 'PENDING', fromDesk: 'Ikeja Allen Ave', toDesk: 'VI Flagship', deskId: 'desk_2', createdAt: new Date(Date.now() - 18000000).toISOString() },
  ];
}

export function getMockBdcMetrics() {
  return {
    activeDesks: 3,
    totalInventory: '₦1.98B',
    settlementQueue: 4,
    activeWalkIns: 14,
    publishedRates: 5,
    complianceFlags: 1,
    dailyVolume: '₦565M',
  };
}
