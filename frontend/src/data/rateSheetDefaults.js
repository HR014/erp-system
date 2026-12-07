export const RATE_SHEET_MODULES = [
  { key: 'SGEOT', label: 'SGEOT', matchProducts: ['Single Girder EOT (SGEOT)'] },
  { key: 'DGEOT', label: 'DGEOT', matchProducts: ['Double Girder EOT (DGEOT)'] },
  { key: 'JIB_CRANE', label: 'Jib Crane', matchProducts: ['Jib Crane'] },
  { key: 'GANTRY_CRANE', label: 'Gantry / Goliath Crane', matchProducts: ['Gantry / Goliath Crane'] },
  { key: 'UNDERSLUNG', label: 'Underslung Crane', matchProducts: ['Underslung Crane'] },
  { key: 'WIRE_ROPE_HOIST', label: 'Electric Wire Rope Hoist', matchProducts: ['Electric Wire Rope Hoist'] },
  { key: 'CHAIN_HOIST', label: 'Electric Chain Hoist', matchProducts: ['Electric Chain Hoist'] },
  { key: 'KBK_LCS', label: 'KBK / LCS Crane', matchProducts: ['KBK / LCS Crane'] },
  { key: 'LCS_CRANE', label: 'Goods Lift', matchProducts: ['Goods Lift'] }
];

export function getModuleKeyForProduct(productType) {
  const found = RATE_SHEET_MODULES.find((m) => m.matchProducts.includes(productType));
  return found ? found.key : 'SGEOT';
}

const EOT_RATE_ROWS = [
  { id: 'steelMaterial', name: 'MS Steel Plate Material', unit: '₹/kg', rate: 65 },
  { id: 'fabricationLabour', name: 'Fabrication Labour', unit: '₹/kg', rate: 25 },
  { id: 'shotBlasting', name: 'Shot Blasting & Painting', unit: '₹/kg', rate: 8 },
  { id: 'steelTransport', name: 'Raw Steel Transport', unit: '₹/kg', rate: 2 },
  { id: 'vfdPanelSg', name: 'VFD Control Panel (SGEOT)', unit: '₹/set', rate: 95000 },
  { id: 'vfdPanelDg', name: 'VFD Control Panel (Heavy/DGEOT)', unit: '₹/set', rate: 165000 },
  { id: 'limitsPendant', name: 'Limit Switches & Pendant', unit: '₹/set', rate: 12000 },
  { id: 'festoonCable', name: 'CT Cable + Festoon Track', unit: '₹/mtr', rate: 5000 },
  { id: 'currentCollector', name: 'Current Collector Set', unit: '₹/set', rate: 6000 },
  { id: 'loadCell', name: 'Load Cell with Display', unit: '₹/nos', rate: 75000 },
  { id: 'rrc', name: 'Radio Remote Control (RRC)', unit: '₹/nos', rate: 45000 },
  { id: 'antiCollision', name: 'Anti-Collision Device', unit: '₹/nos', rate: 15000 },
  { id: 'icSgeot', name: 'I&C Charges (SGEOT)', unit: '₹/set', rate: 75000 },
  { id: 'icDgeot', name: 'I&C Charges (DGEOT)', unit: '₹/set', rate: 125000 },
  { id: 'transportSite', name: 'Site Transportation', unit: '₹/lot', rate: 30000 }
];

const eotRateSheet = (moduleKey) => ({
  title: moduleKey + ' Raw Cost Sheet',
  inflationPct: 0,
  rows: EOT_RATE_ROWS
    .filter(({ id }) => moduleKey === 'DGEOT' ? !['vfdPanelSg', 'icSgeot'].includes(id) : id !== 'icDgeot')
    .map((row) => moduleKey === 'SGEOT' && row.id === 'vfdPanelDg'
      ? { ...row, name: 'VFD Control Panel (Heavy SGEOT)' }
      : { ...row })
});

export const DEFAULT_RATE_SHEETS = {
  SGEOT: eotRateSheet('SGEOT'),
  DGEOT: eotRateSheet('DGEOT'),
  JIB_CRANE: {
    title: 'Jib Crane Raw Cost Sheet',
    inflationPct: 0,
    rows: [
      { id: 'columnSteel', name: 'Pillar Pipe & Arm Fabrication', unit: '₹/kg', rate: 105 },
      { id: 'slewingAssembly', name: 'Slewing Bearing & Motorized Drive', unit: '₹/set', rate: 115000 },
      { id: 'hoistUnit', name: 'Electric Chain / Wire Hoist (Base)', unit: '₹/nos', rate: 165000 },
      { id: 'anchorTemplate', name: 'Foundation J-Bolts & Base Plate', unit: '₹/set', rate: 28000 },
      { id: 'jibIc', name: 'Installation & Load Test', unit: '₹/job', rate: 65000 },
      { id: 'jibTransport', name: 'Transportation', unit: '₹/lot', rate: 15000 }
    ]
  },
  GANTRY_CRANE: {
    title: 'Gantry / Goliath Crane Raw Cost Sheet',
    inflationPct: 0,
    rows: [
      { id: 'gantrySteel', name: 'Box Girder & A-Frame Legs Steel', unit: '₹/kg', rate: 102 },
      { id: 'outdoorPkg', name: 'Outdoor IP55 + Canopy + Storm Clamps', unit: '₹/set', rate: 85000 },
      { id: 'cableReel', name: 'Motorized Cable Reeling Drum', unit: '₹/set', rate: 110000 },
      { id: 'groundRail', name: 'Ground Rail (ISCR-50)', unit: '₹/mtr', rate: 2200 },
      { id: 'gantryIc', name: 'Erection & Commissioning', unit: '₹/job', rate: 120000 }
    ]
  },
  UNDERSLUNG: {
    title: 'Underslung Crane Raw Cost Sheet',
    inflationPct: 0,
    rows: [
      { id: 'ucSteel', name: 'Girder & Suspension Bracket Steel', unit: '₹/kg', rate: 100 },
      { id: 'ucTrolley', name: 'Underslung End Carriages & Wheels', unit: '₹/set', rate: 125000 },
      { id: 'ucHoist', name: 'Low-Headroom Hoist Unit', unit: '₹/nos', rate: 245000 },
      { id: 'ucIc', name: 'Installation & Load Test', unit: '₹/job', rate: 55000 }
    ]
  },
  WIRE_ROPE_HOIST: {
    title: 'Electric Wire Rope Hoist Raw Cost Sheet',
    inflationPct: 0,
    rows: [
      { id: 'hoistBase', name: 'Electric Wire Rope Hoist Unit (Per Quotation Capacity)', unit: '₹/nos', rate: 140000 },
      { id: 'trolleyDrive', name: 'Motorized Monorail Trolley', unit: '₹/nos', rate: 48000 },
      { id: 'cTrack', name: 'C-Track Festooning', unit: '₹/mtr', rate: 2200 },
      { id: 'hoistPanel', name: 'Control Panel & Pendant', unit: '₹/set', rate: 32000 }
    ]
  },
  CHAIN_HOIST: {
    title: 'Electric Chain Hoist Raw Cost Sheet',
    inflationPct: 0,
    rows: [
      { id: 'hoistBase', name: 'Electric Chain Hoist Unit (Per Quotation Capacity)', unit: '₹/nos', rate: 95151 },
      { id: 'trolleyDrive', name: 'Manual / Motorized Trolley Add-on (if applicable)', unit: '₹/nos', rate: 0 }
    ]
  },
  KBK_LCS: {
    title: 'KBK / LCS Crane Raw Cost Sheet',
    inflationPct: 0,
    rows: [
      { id: 'kbkRail', name: 'KBK Rail', unit: 'per m', rate: 0 },
      { id: 'kbkTrolley', name: 'Crane Trolley', unit: 'per unit', rate: 0 },
      { id: 'kbkStructure', name: 'Support Structure', unit: 'per set', rate: 0 }
    ]
  },
  LCS_CRANE: {
    title: 'Goods Lift Raw Cost Sheet',
    inflationPct: 0,
    rows: [
      { id: 'mastSteel', name: 'Guide Mast & Structural Frame', unit: '₹/kg', rate: 98 },
      { id: 'msCage', name: 'MS Cage & Interlocked Gates', unit: '₹/set', rate: 185000 },
      { id: 'liftDrive', name: 'Hoist Drive & Gear Motor', unit: '₹/set', rate: 195000 },
      { id: 'floorBox', name: 'Floor Control & Safety Interlocks', unit: '₹/stop', rate: 28000 },
      { id: 'lcsIc', name: 'Erection & Safety Commissioning', unit: '₹/job', rate: 95000 }
    ]
  }
};


export const isEotRateModule = (moduleKey) => moduleKey === 'SGEOT' || moduleKey === 'DGEOT';

export function loadStoredRateSheets() {
  try {
    return JSON.parse(localStorage.getItem('erp_rate_sheets')) || {};
  } catch {
    return {};
  }
}

export function resolveRateSheets(stored = {}) {
  const resolved = { ...DEFAULT_RATE_SHEETS, ...stored };
  delete resolved.EOT_SHARED;
  for (const moduleKey of ['SGEOT', 'DGEOT']) {
    const defaults = DEFAULT_RATE_SHEETS[moduleKey];
    const saved = stored[moduleKey] ?? stored.EOT_SHARED;
    const savedRows = new Map((Array.isArray(saved?.rows) ? saved.rows : []).map((row) => [row.id, row]));
    resolved[moduleKey] = {
      ...defaults,
      inflationPct: saved?.inflationPct ?? defaults.inflationPct,
      rows: defaults.rows.map((row) => ({ ...row, rate: savedRows.get(row.id)?.rate ?? row.rate }))
    };
  }
  return resolved;
}
