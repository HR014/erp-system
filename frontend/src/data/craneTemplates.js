import { CARLSTAHL_HOIST_DATA, getEotPlateDimensions, getEotMainPlateWeight } from './eotCostingMaster.js';

const UPPER_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function formatDisplayDate(val) {
  if (!val) return '-';
  const s = String(val).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const m = Number(iso[2]) - 1;
    return `${iso[3]}-${UPPER_MONTHS[m] || iso[2]}-${iso[1]}`;
  }
  const dmy = s.match(/^(\d{1,2})[-/\s]([A-Za-z]{3}|\d{1,2})[-/\s](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const mon = /^\d+$/.test(dmy[2]) ? (UPPER_MONTHS[Number(dmy[2]) - 1] || dmy[2]) : dmy[2].toUpperCase();
    return `${day}-${mon}-${dmy[3]}`;
  }
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    return `${String(d.getDate()).padStart(2, '0')}-${UPPER_MONTHS[d.getMonth()]}-${d.getFullYear()}`;
  }
  return s.toUpperCase();
}

export const PRODUCT_TYPES = [
  'Single Girder EOT (SGEOT)',
  'Double Girder EOT (DGEOT)',
  'Jib Crane',
  'Gantry / Goliath Crane',
  'Underslung Crane',
  'Electric Wire Rope Hoist',
  'Electric Chain Hoist',
  'KBK / LCS Crane',
  'Goods Lift',
  'Other / Custom Requirement'
];


export const WHEEL_BLOCK_CATALOG = {
  125: { code: 'CRWB 125', DemoWorks: 100, carlstahl: 100 },
  160: { code: 'CRWB 160', DemoWorks: 100, carlstahl: 100 },
  200: { code: 'CRWB 200', DemoWorks: 100, carlstahl: 100 },
  250: { code: 'CRWB 250', DemoWorks: 100, carlstahl: 100 },
  320: { code: 'CRWB 320', DemoWorks: 100, carlstahl: 100 },
  400: { code: 'CRWB 400', DemoWorks: 100, carlstahl: 100 }
};

export const GANTRY_ISMB_RATES = {
  'ISMB 200': 100,
  'ISMB 250': 100,
  'ISMB 300': 100,
  'ISMB 350': 100,
  'ISMB 400': 100,
  'ISMB 450': 100,
  'ISMB 500': 100,
  'ISMB 550': 100,
  'ISMB 600': 100
};

export const RAIL_RATES = {
  '40x30 Square Bar': 100,
  '40x32 Square Bar': 100,
  '40x40 Square Bar': 100,
  '50x30 Square Bar': 100,
  '50x40 Square Bar': 100
};

export const BUSBAR_RATES = {
  'Silver Line (125A GI Shrouded)': 100,
  'Safe Lane (125A GI Shrouded)': 100,
  'Crane Kit NBM (125A)': 100
};


export const HOIST_CATALOG = {
  DemoWorks: {
    1: { 6: 100, 9: 100, 12: 100 },
    2: { 6: 100, 9: 100, 12: 100 },
    3: { 6: 100, 9: 100, 12: 100 },
    5: { 6: 100, 9: 100, 12: 100 },
    7.5: { 6: 100, 9: 100, 12: 100 },
    10: { 6: 100, 9: 100, 12: 100 },
    15: { 6: 100, 9: 100, 12: 100 }
  },
  Carlstahl: {
    1: { 6: 100, 9: 100, 12: 100 },
    2: { 6: 100, 9: 100, 12: 100 },
    3: { 6: 100, 9: 100, 12: 100 },
    5: { 6: 100, 9: 100, 12: 100 },
    7.5: { 6: 100, 9: 100, 12: 100 },
    10: { 6: 100, 9: 100, 12: 100 },
    15: { 6: 100, 9: 100, 12: 100 }
  }
};

// Illustrative catalog only. Never use these rows for engineering or purchasing.
const demoCatalog = series => Object.fromEntries([1,2,3,5,7.5,10,15].map(cap => [cap, {
  model: 'DEMO-' + series + '-' + cap, wheelDia:160, hoistSpeed:'Sample', hoistKw:'Sample',
  rope:'Sample', falls:'Sample', ltKw:'Sample', ctKw:'Sample', ctSpeed:'Sample', ctWheel:'Sample'
}]));
export const MALGUDI_SG_HOIST_SPECS = demoCatalog('SG');

export const MALGUDI_DG_HOIST_SPECS = demoCatalog('DG');

export const MOTOR_RATINGS = demoCatalog('Motor');


function getMalgudiHoistSpec(isDoubleGirder, capacity) {
  const table = isDoubleGirder ? MALGUDI_DG_HOIST_SPECS : MALGUDI_SG_HOIST_SPECS;
  const capacities = Object.keys(table).map(Number).sort((a, b) => a - b);
  const modelCapacity = capacities.find((value) => value >= capacity) ?? capacities.at(-1);
  return table[modelCapacity];
}

export function getEotHoistPricing({ isDoubleGirder, capacity, hol, hoistMake }) {
  const rateCapacity = [1, 2, 3, 5, 7.5, 10, 15].reduce((nearest, option) =>
    Math.abs(option - capacity) < Math.abs(nearest - capacity) ? option : nearest
  );
  const rateLift = hol <= 6 ? 6 : hol <= 9 ? 9 : 12;
  const basePrice = HOIST_CATALOG[hoistMake]?.[rateCapacity]?.[rateLift] ?? 500;
  const model = hoistMake === 'Carlstahl'
    ? CARLSTAHL_HOIST_DATA.find((row) => row.capKg === rateCapacity * 1000)?.model
    : getMalgudiHoistSpec(isDoubleGirder, capacity)?.model;

  return {
    model,
    rateCapacity,
    rateLift,
    unitPrice: isDoubleGirder ? Math.round(basePrice * 1.65) : basePrice
  };
}

export function eotPanelChoice(isDoubleGirder, capacity, choice) {
  if (choice === 'none' || choice === 'vfdPanelDg') return choice;
  if (choice === 'vfdPanelSg' && !isDoubleGirder) return choice;
  return isDoubleGirder || Number(capacity) >= 7.5 ? 'vfdPanelDg' : 'vfdPanelSg';
}

export function calculateEotCosting({
  isDoubleGirder = false,
  capacity = 5,
  span = 16,
  hol = 9,
  bayLength = 35,
  qty = 1,
  hoistMake = 'Carlstahl',
  gantrySection = 'ISMB 350',
  railSection = '50x40 Square Bar',
  busbarMake = 'Silver Line (125A GI Shrouded)',
  includeGantry = false,
  includeRailBusbar = true,
  includeRail = includeRailBusbar,
  includeBusbar = includeRailBusbar,
  panelChoice = 'auto',
  limitsPendant = true,
  festoonCable = true,
  currentCollector = true,
  installation = true,
  transportSite = true,
  includeLoadCell = false,
  includeRrc = false,
  includeAntiCollision = false,
  profitMarginPct = 30,
  plateOverrides = {},
  customSheet = null
}) {
  const getRate = (id, fallback) => {
    const row = customSheet?.rows?.find((r) => r.id === id);
    return row ? Number(row.rate) : fallback;
  };

  const cap = Number(capacity) || 5;
  const sp = Number(span) || 16;
  const lift = Number(hol) || 9;
  const bay = Number(bayLength) || 0;
  const craneQty = Number(qty) || 1;

  // 1. Girder Steel Weight estimation (based on DemoWorks Admin Rate Sheet)
  const steelRatePerKg =
    getRate('steelMaterial', 100) +
    getRate('fabricationLabour', 100) +
    getRate('shotBlasting', 100) +
    getRate('steelTransport', 100);
  const singleGirderKgPerMtr = 110 + cap * 14 + sp * 4.5;
  const girderCount = isDoubleGirder ? 2 : 1;
  const nominalGirderWeight = singleGirderKgPerMtr * sp * girderCount;
  const plates = getEotPlateDimensions(isDoubleGirder ? 'DG EOT' : 'SG EOT', cap, sp, plateOverrides);
  const plateWeight = getEotMainPlateWeight(plates.dimensions, sp, girderCount);
  const basePlateWeight = getEotMainPlateWeight(plates.base, sp, girderCount);
  // Adjust the existing estimate by the change in main plate weight.
  const girderWtKg = (Number.isFinite(plateWeight)
    ? (plates.reference ? Math.max(0, nominalGirderWeight + plateWeight - basePlateWeight) : plateWeight)
    : nominalGirderWeight) * 1.05;
  const girderCost = girderWtKg * steelRatePerKg;

  // Maintenance Platform (required on DGEOT, optional short platform on SGEOT)
  const platformWtKg = isDoubleGirder ? sp * 75 * 1.05 : 367.5;
  const platformCost = platformWtKg * steelRatePerKg;

  // End Carriage Fabrication
  const endCarriageCost = (800 + sp * 50) * (isDoubleGirder ? 1.35 : 1);

  // 2. Hoist lookup and 3. wheel block lookup
  const { rateCapacity, unitPrice: hoistCost } = getEotHoistPricing({ isDoubleGirder, capacity: cap, hol: lift, hoistMake });
  const motorSpec = MOTOR_RATINGS[rateCapacity] || MOTOR_RATINGS[5];
  const wbDia = isDoubleGirder ? Math.max(160, motorSpec.wheelDia) : motorSpec.wheelDia;
  const wheelBlockEntry = WHEEL_BLOCK_CATALOG[wbDia] || WHEEL_BLOCK_CATALOG[160];
  const wheelBlockCost = hoistMake === 'Carlstahl' ? wheelBlockEntry.carlstahl : wheelBlockEntry.DemoWorks;

  // 4. Electricals, VFD Panel & Safety (pulled from Admin Rate Sheet)
  const panel = eotPanelChoice(isDoubleGirder, cap, panelChoice);
  const vfdPanelCost = panel === 'none' ? 0 : getRate(panel, panel === 'vfdPanelDg' ? 5500 : 3500);
  const limitsPendantCost = limitsPendant ? getRate('limitsPendant', 100) : 0;
  const festoonCableCost = festoonCable ? sp * getRate('festoonCable', 100) : 0;
  const currentCollectorCost = currentCollector ? getRate('currentCollector', 100) : 0;
  const loadCellCost = includeLoadCell ? getRate('loadCell', 100) : 0;
  const rrcCost = includeRrc ? getRate('rrc', 100) : 0;
  const antiCollisionCost = includeAntiCollision ? getRate('antiCollision', 100) : 0;

  const rawCraneCost =
    girderCost +
    platformCost +
    endCarriageCost +
    hoistCost +
    wheelBlockCost +
    vfdPanelCost +
    limitsPendantCost +
    festoonCableCost +
    currentCollectorCost +
    loadCellCost +
    rrcCost +
    antiCollisionCost;

  const inputMargin = Number(profitMarginPct);
  const marginPct = profitMarginPct === '' || profitMarginPct == null || !Number.isFinite(inputMargin)
    ? 30
    : inputMargin;
  const craneUnitSellingPrice = Math.round(rawCraneCost * (1 + marginPct / 100));
  const craneWeightTon = Number(((girderWtKg + platformWtKg + 950) / 1000).toFixed(2));
  const wheelLoadTon = Number(((craneWeightTon * 0.42) + cap * 0.38).toFixed(2));

  // 5. Runway / Gantry / Busbar / Rail / I&C
  const runwayRailMtrs = bay * 2;
  const gantryRate = GANTRY_ISMB_RATES[gantrySection] || 100;
  const railRate = RAIL_RATES[railSection] || 100;
  const busbarRate = BUSBAR_RATES[busbarMake] || 100;

  const lineItems = [
    {
      itemName: `Design, Manufacturing and Supply of ${isDoubleGirder ? 'Double' : 'Single'} Girder EOT Crane (${cap}T)`,
      description: `Span: ${sp}m | HOL: ${lift}m | ${hoistMake} Hoist | Class 2m/M5${panel === "none" ? "" : " | Fuji/Schneider VFD"}`,
      quantity: craneQty,
      unit: 'NOS',
      unitPrice: craneUnitSellingPrice
    }
  ];

  if (includeGantry && runwayRailMtrs > 0) {
    lineItems.push({
      itemName: `Design, Manufacturing & Supply of Gantry Girder (${gantrySection})`,
      description: `Runway both sides (${runwayRailMtrs} mtrs)`,
      quantity: runwayRailMtrs,
      unit: 'MTR',
      unitPrice: gantryRate
    });
  }

  const suppliesBusbar = includeBusbar && bay > 0;
  const suppliesRail = includeRail && bay > 0;
  if (suppliesBusbar) {
    lineItems.push({
      itemName: `Supply of Shrouded Bus Bar 125A (${busbarMake.split(' ')[0]})`,
      description: `4-Pole GI Shrouded DSL Bus Bar along ${bay}m bay`,
      quantity: bay,
      unit: 'MTR',
      unitPrice: busbarRate
    });
  }
  if (suppliesRail) {
    lineItems.push({
      itemName: `Supply of Runway Rail (${railSection})`,
      description: `Both sides (${runwayRailMtrs} mtrs)`,
      quantity: runwayRailMtrs,
      unit: 'MTR',
      unitPrice: railRate
    });
  }

  const installationScope = [...(suppliesBusbar ? ['Bus Bar'] : []), ...(suppliesRail ? ['Rail'] : [])];
  if (installation) lineItems.push({
    itemName: 'Installation, Testing & Commissioning (I&C)',
    description: installationScope.length
      ? ['Crane', ...installationScope].join(' + ') + ' erection and load testing'
      : 'Site erection & commissioning',
    quantity: craneQty,
    unit: 'SET',
    unitPrice: isDoubleGirder ? getRate('icDgeot', 100) : getRate('icSgeot', 100)
  });

  if (transportSite) lineItems.push({
    itemName: 'Transportation Charges',
    description: 'Ex-Works Bhosari Pune to Customer Site',
    quantity: 1,
    unit: 'LOT',
    unitPrice: getRate('transportSite', 100)
  });

  const malgudiSpec = getMalgudiHoistSpec(isDoubleGirder, cap);
  const isMalgudi = hoistMake !== 'Carlstahl';

  const specs = isMalgudi && malgudiSpec
    ? [
        { key: 'Crane Type', value: `${isDoubleGirder ? 'DG EOT' : 'SG EOT'} CRANE OF ${cap} MT` },
        { key: 'Design Standard', value: 'IS:3177, IS:3938 & IS:807 (Class II / M5)' },
        { key: 'Span / Height of Lift', value: `${sp} Mtr Span | ${lift} Mtr HOL` },
        { key: 'Bay Length / Location', value: `${bay > 0 ? `${bay} Mtr` : 'Existing'} | Indoor (Ambient Temp. 50°C)` },
        { key: 'Hoist Make & Model', value: `DemoWorks Make (${malgudiSpec.model})` },
        { key: 'Main Hoist Speed & Motor', value: `${malgudiSpec.hoistSpeed} | ${malgudiSpec.hoistKw} (NORD / IC Bauer Make)` },
        { key: 'Wire Rope & Falls', value: `${malgudiSpec.rope} (Usha Martin Make, IWRC 1960 N/Sq.mm) | ${malgudiSpec.falls}` },
        { key: 'Cross Travel (CT)', value: `${malgudiSpec.ctSpeed} | ${malgudiSpec.ctKw} | ${malgudiSpec.ctWheel}${panel === 'none' ? '' : ' | VFD Control'}` },
        { key: 'Long Travel (LT)', value: `5~15 m/min | ${motorSpec.ltKw} | Ø${wbDia}mm Wheel${panel === 'none' ? '' : ' | VFD Control'}` },
        { key: 'Power & Control Supply', value: '415 V ± 10%, 3 Phase AC, 50 Hz | Control Voltage: 110V AC' },
        { key: 'Brake, Hook & Bearings', value: 'DC Electromagnetic Disc Brake | Single Shank Swiveling Hook (Moozumder & Moozumder) | FAG / ARB / NBC Bearings' },
        { key: 'Est. Crane Weight & Wheel Load', value: `Approx. ${craneWeightTon} T | Wheel Load: ${wheelLoadTon} T` },
        { key: 'Safety Features', value: `${limitsPendant ? 'Rotary & Gravity Hoist Limit Switch, Lever Type CT Limit Switch, ' : ''}LT Hooter/Flasher${includeAntiCollision ? ', Anti-Collision' : ''}${includeLoadCell ? ', Load Cell' : ''}${includeRrc ? ', Radio Remote' : ''}` }
      ]
    : [
        { key: 'Crane Type', value: `${isDoubleGirder ? 'DG EOT' : 'SG EOT'} CRANE OF ${cap} MT` },
        { key: 'Design Standard', value: 'IS:3177-1999 & IS:807-2006 (Class 2m / M5)' },
        { key: 'Span / Height of Lift', value: `${sp} Mtr Span | ${lift} Mtr HOL` },
        { key: 'Bay Length / Location', value: `${bay > 0 ? `${bay} Mtr` : 'Existing'} | Indoor` },
        { key: 'Hoist Make', value: 'Carl Stahl Craftsman (German Make)' },
        { key: 'Hoist Speed & Motor', value: `${motorSpec.hoistSpeed} | ${motorSpec.hoistKw}` },
        { key: 'Rope Dia & Falls', value: `${motorSpec.rope} | 4/1 Reeving` },
        { key: 'Cross Travel (CT)', value: `5~20 m/min | ${motorSpec.ctKw}${panel === 'none' ? '' : ' | Fuji VFD'}${festoonCable ? ' | Festoon Cable' : ''}` },
        { key: 'Long Travel (LT)', value: `5~15 m/min | ${motorSpec.ltKw} | Ø${wbDia}mm Wheel${panel === 'none' ? '' : ' | Fuji VFD'}` },
        { key: 'Est. Crane Weight & Wheel Load', value: `Approx. ${craneWeightTon} T | Wheel Load: ${wheelLoadTon} T` },
        { key: 'Safety Features', value: `${limitsPendant ? 'Limit Switches, EM Disc Brakes, ' : 'EM Disc Brakes, '}LT Hooter/Flasher${includeAntiCollision ? ', Anti-Collision' : ''}${includeLoadCell ? ', Load Cell' : ''}${includeRrc ? ', Radio Remote' : ''}` }
      ];

  const otherSupplyCost = lineItems.slice(1).reduce((total, item) => total + item.quantity * item.unitPrice, 0);
  const craneUnitCost = Math.round(rawCraneCost);
  const summary = {
    panel, vfdPanelCost,
    marginPct,
    rawCraneCost: craneUnitCost,
    craneUnitSellingPrice,
    projectCostBeforeMargin: craneUnitCost * craneQty + otherSupplyCost,
    marginAmount: (craneUnitSellingPrice - craneUnitCost) * craneQty,
    projectCostWithMargin: craneUnitSellingPrice * craneQty + otherSupplyCost
  };

  return {
    lineItems,
    specs,
    summary,
    plateDimensions: plates.dimensions,
    craneUnitSellingPrice,
    craneWeightTon,
    wheelLoadTon
  };
}

export const isModularCrane = (type) => type === 'KBK / LCS Crane';

const modularCraneSpecs = (craneType) => [
  { key: 'Type of Crane', value: craneType },
  { key: 'Crane Capacity (SWL)', value: '' },
  { key: 'Hoist Make', value: 'DemoWorks' },
  { key: 'Span / Width', value: '' },
  { key: 'Height', value: '' },
  { key: 'Bay Length', value: '' },
  { key: 'Operation', value: 'From Floor Through Pendant Push Button Control' },
  { key: 'Location', value: 'Indoor' },
  { key: 'Number of CT', value: '1 No.' },
  { key: 'Number of Hoists', value: '1 No.' },
  { key: 'Cross Travel & Long Travel', value: 'Manual Push-Pull / Motorized' },
  { key: 'Cross Travel & Long Travel Brake Type', value: 'Buffer / Electromagnetic Disc Brake' },
  { key: 'Painting', value: 'RAL 1028 Epoxy Paint' },
  { key: 'MPCB Box', value: '1 No.' },
  { key: 'Power Supply', value: '415 V, 3 Phase, 50 Hz AC' },
  { key: 'Control Voltage', value: '24 V / 110 V AC' },
  { key: 'Qty', value: '1' },
  { key: 'Support Structure', value: 'Our Scope / Customer Scope (Existing)' }
];

export function buildJibCraneSpecs({ rotation = 'Manual', crossTravel = 'Motorized', capacity = '', span = '', lift = '' } = {}) {
  const motorized = rotation === 'Motorized';
  const structure = 'Jib Crane Structure';
  const rotationMotor = 'Motor Specification - Rotation';
  return [
    { key: 'Type of Crane', value: 'Jib Crane' },
    { key: 'Crane Capacity (SWL)', value: capacity },
    { key: 'Span / Arm Length', value: span },
    { key: 'Total Height', value: 'Will be confirmed' },
    { key: 'Lifting Height', value: lift },
    { key: 'Rotation Angle', value: motorized ? '350 degrees' : '270 degrees' },
    { key: 'Operation', value: 'From Floor Through Pendant Push Button Control' },
    { key: 'Location', value: 'Indoor' },
    { key: 'Hoisting (Up / Down)', value: 'Electric' },
    { key: 'Hoist Cross Travel', value: crossTravel },
    { key: 'Rotation Drive', value: rotation },
    { key: 'Painting', value: 'RAL Epoxy Paint as per requirement' },
    { key: 'MPCB Box', value: '1 No.' },
    ...(motorized ? [
      { key: 'RRC (Radio Remote Control)', value: 'N/A' }
    ] : []),
    { key: 'Hoist Make', value: '' },
    { key: 'Column', value: 'Round Pipe', group: structure },
    { key: 'Arm', value: motorized ? 'I Beam' : 'ISMB / Box Girder', group: structure },
    { key: 'Vertical Support', value: 'ISMB / Box Girder', group: structure },
    { key: 'Hardware', value: 'Standard', group: structure },
    { key: 'Surface Treatment', value: 'Standard', group: structure },
    ...(motorized ? [
      { key: 'Speed', value: '0.5-1 m/min', group: rotationMotor },
      { key: 'Motor Power', value: '2.2 kW', group: rotationMotor },
      { key: 'Motor Make', value: 'SEW / Nord', group: rotationMotor }
    ] : [])
  ];
}

export const CRANE_TEMPLATES = {
  'Single Girder EOT (SGEOT)': {
    defaultSubject: 'Offer for supply of SG EOT Crane of 5T Capacity',
    specs: calculateEotCosting({ isDoubleGirder: false, capacity: 5, span: 16, hol: 9, bayLength: 35 }).specs,
    defaultItems: calculateEotCosting({ isDoubleGirder: false, capacity: 5, span: 16, hol: 9, bayLength: 35 }).lineItems
  },
  'Double Girder EOT (DGEOT)': {
    defaultSubject: 'Offer for supply of DG EOT Crane of 10T Capacity',
    specs: calculateEotCosting({ isDoubleGirder: true, capacity: 10, span: 16, hol: 9, bayLength: 35 }).specs,
    defaultItems: calculateEotCosting({ isDoubleGirder: true, capacity: 10, span: 16, hol: 9, bayLength: 35 }).lineItems
  },
  'Jib Crane': {
    defaultSubject: 'Offer for supply of Pillar Mounted Jib Crane',
    specs: buildJibCraneSpecs(),
    defaultItems: [
      { itemName: 'Design, Manufacturing & Supply of Pillar Mounted Jib Crane', description: 'Tubular column, slewing bearing assembly, arm & electric hoist', quantity: 1, unit: 'NOS', unitPrice: 100 },
      { itemName: 'Installation & Commissioning', description: 'Anchor bolt template, erection & load test', quantity: 1, unit: 'JOB', unitPrice: 100 },
      { itemName: 'Transportation', description: 'Ex-Works Pune to Site', quantity: 1, unit: 'LOT', unitPrice: 100 }
    ]
  },
  'Gantry / Goliath Crane': {
    defaultSubject: 'Offer for supply of Outdoor Gantry / Goliath Crane',
    specs: [
      { key: 'Type & Standard', value: 'Full Gantry / Goliath Crane (A-Frame Legs) — IS 3177 / IS 807' },
      { key: 'Safe Working Load (SWL)', value: '5 Ton (5000 kg)' },
      { key: 'Span + Cantilever', value: '12.0m Span + 2.0m Cantilever' },
      { key: 'Height of Lift (HOL)', value: '7.0 Meters' },
      { key: 'Duty Class', value: 'Class 2m / M5 Outdoor Duty' },
      { key: 'Outdoor Protection', value: 'IP55 Motors, Rain Canopy, Storm Rail Clamps' },
      { key: 'Control', value: 'Radio Remote Control (RRC) + Backup Pendant' }
    ],
    defaultItems: [
      { itemName: 'Design, Manufacturing & Supply of Gantry Crane', description: 'Box girder, A-frame legs, end carriages & wire rope hoist', quantity: 1, unit: 'SET', unitPrice: 100 },
      { itemName: 'Cable Reeling Drum & Rail', description: 'Spring/Motorized cable reel + ground rail', quantity: 1, unit: 'SET', unitPrice: 100 },
      { itemName: 'Erection & Commissioning', description: 'Site assembly, alignment & load testing', quantity: 1, unit: 'JOB', unitPrice: 100 }
    ]
  },
  'Underslung Crane': {
    defaultSubject: 'Offer for supply of Underslung EOT Crane',
    specs: [
      { key: 'Crane Type', value: 'Single Girder Underslung Crane (IS 500)' },
      { key: 'Safe Working Load (SWL)', value: '2 MT (2000 kg)' },
      { key: 'Hoist Make', value: 'Carl Stahl Craftsman / DemoWorks' },
      { key: 'Suspension', value: 'Suspended from existing roof truss / portal I-beams' },
      { key: 'Control', value: 'Pendant Push Button with VFD Smooth Start/Stop' }
    ],
    defaultItems: [
      { itemName: 'Design, Manufacturing & Supply of Underslung Crane', description: 'Bridge girder, underslung end carriages & hoist unit', quantity: 1, unit: 'NOS', unitPrice: 100 },
      { itemName: 'Installation & Commissioning', description: 'Erection & load test', quantity: 1, unit: 'JOB', unitPrice: 100 }
    ]
  },
  'Electric Wire Rope Hoist': {
    defaultSubject: 'Offer for supply of Electric Wire Rope Hoist (Carlstahl / DemoWorks)',
    specs: [
      { key: 'Hoist Type', value: 'Electric Wire Rope Hoist — IS 500 (Single Girder / Monorail)' },
      { key: 'Make / Series', value: 'Carl Stahl Craftsman (CLH) / DemoWorks (UMH-H-ICB)' },
      { key: 'Safe Working Load (SWL)', value: '2000 kg (2 Ton)' },
      { key: 'Height of Lift (HOL)', value: '6.0 / 9.0 Meters' },
      { key: 'Hoisting / CT Speed', value: '4.0 / 1.0 m/min | CT: 15~20 m/min (Fuji VFD)' },
      { key: 'Trolley', value: 'Motorized Monorail Trolley (ISMB 200-350)' }
    ],
    defaultItems: [
      { itemName: 'Supply of Electric Wire Rope Hoist with Motorized Trolley', description: 'Complete with wire rope, hook block, VFD panel & pendant', quantity: 1, unit: 'NOS', unitPrice: 100 }
    ]
  },
  'Electric Chain Hoist': {
    defaultSubject: 'Offer for supply of Electric Chain Hoist',
    specs: [
      { key: 'Hoist Type', value: 'Electric Chain Hoist — D Series / E Series / TEJ Make' },
      { key: 'Safe Working Load (SWL)', value: '1000 kg (1 Ton) / 250 kg / 500 kg / 2000 kg' },
      { key: 'Height of Lift (HOL)', value: '4.0 / 6.0 Meters' },
      { key: 'Hoisting Speed', value: '5.4 m/min (Single / Dual Speed)' },
      { key: 'Trolley Type', value: 'Hook Suspension / Push-Pull / Geared / Motorized Trolley' },
      { key: 'Safety Features', value: 'Upper & Lower Limit Switch, Overload Slip Clutch, EM Disc Brake' }
    ],
    defaultItems: [
      { itemName: 'Supply of Electric Chain Hoist (1T, 6m Lift)', description: 'With load chain, chain bag, pendant & motorized/manual trolley', quantity: 1, unit: 'NOS', unitPrice: 100 }
    ]
  },
  'KBK / LCS Crane': {
    defaultSubject: 'Supply of KBK System and Support Structure',
    specs: modularCraneSpecs('KBK Rail System'),
    defaultItems: [
      { itemName: 'Supply of KBK / LCS Crane', description: '', quantity: 1, unit: 'SET', unitPrice: 100 }
    ]
  },
  'Goods Lift': {
    defaultSubject: 'Offer for supply of Industrial Goods Lift',
    specs: [
      { key: 'Equipment Type', value: 'Wall-Supported Industrial Goods Lift' },
      { key: 'Rated Capacity', value: '' },
      { key: 'Travel & Stops', value: '' },
      { key: 'Safety Devices', value: 'Electro-mechanical gate interlocks, limit switches, slack rope switch' }
    ],
    defaultItems: [
      { itemName: 'Design, Manufacturing & Supply of Goods Lift', description: 'Guide mast, cage, hoist drive & floor interlocks', quantity: 1, unit: 'SET', unitPrice: 100 },
      { itemName: 'Installation & Commissioning', description: 'Erection & safety testing', quantity: 1, unit: 'JOB', unitPrice: 100 }
    ]
  },
  'Other / Custom Requirement': {
    defaultSubject: 'Offer for supply of Custom Material Handling / Spares',
    specs: [
      { key: 'Item / Equipment', value: '' },
      { key: 'Technical Specification', value: '' },
      { key: 'Quantity / Scope', value: '' },
      { key: 'Special Notes', value: '' }
    ],
    defaultItems: [
      { itemName: 'Supply of Custom Equipment / Spares', description: 'As per technical specification', quantity: 1, unit: 'NOS', unitPrice: 100 }
    ]
  }
};

export const DEFAULT_SUPPLIER_SCOPE =
  '1. Design, engineering, GA drawing & QAP submission for client approval.\n' +
  '2. Procurement of certified materials, manufacturing, assembly, and shop-floor testing as per the Commercial Price Schedule.\n' +
  '3. Supply, transportation, and Installation & Commissioning (as specified in the Commercial Price Schedule).';

export const DEFAULT_CUSTOMER_SCOPE =
  '1. Forklifts, Hydra Cranes etc. required for material movement at site in your scope.\n' +
  '2. Load required for Load Test in your scope.\n' +
  '3. All civil work, foundation in your scope.\n' +
  '4. Any activities/equipment not explicitly mentioned in our scope shall be in your scope.';

export const DEFAULT_PAYMENT_TERM = '100% against Proforma Invoice prior to dispatch.';
export const DEFAULT_DELIVERY_TERM = '6 to 8 weeks from date of firm PO / GA approval.';

const paymentTermsPattern = /^([\t ]*(?:\d+[.)][\t ]*)?Payment terms:[\t ]*)([^\r\n]*)(?:\r?\n[\t ]*[^\w\r\n]*Our payment terms will be:[\t ]*([^\r\n]*))?/im;

export function readPaymentTerm(terms) {
  const match = String(terms || '').match(paymentTermsPattern);
  return (match?.[2]?.trim() || match?.[3]?.trim() || '');
}

export function formatPaymentTerms(terms, wording = readPaymentTerm(terms)) {
  const source = String(terms || '');
  if (!paymentTermsPattern.test(source) || !wording.trim()) return source;
  return source.replace(paymentTermsPattern, (_match, label) => label.trimEnd() + ' ' + wording.trim());
}

export const DEFAULT_COMMERCIAL_TERMS =
  '1. Validity: The offer is valid for 30 days from the date of receipt.\n' +
  `2. Delivery terms: ${DEFAULT_DELIVERY_TERM}\n` +
  '3. Price basis: The quoted prices are on each ex-work, basis.\n' +
  '4. Packing & forwarding @2%, extra, freight charges at actual extra.\n' +
  '5. Insurance: To be arranged by you.\n' +
  '6. GST TAX: @18%\n' +
  `7. Payment terms: ${DEFAULT_PAYMENT_TERM}\n` +
  '8. Inspection: At Our Works.\n' +
  '9. Warranty: Product supplied by us shall be warranted for material of construction, good workmanship and against any design deficiency for the period of 12 months from the date of dispatch. Equipment warranty is valid against defective workmanship and / or poor performance of the system only. Our liability is limited to repair or replace the same and not subject to any wear/tear or Modification of consumables/spares.\n' +
  '10. Deviations: In case of any deviations or additions required in the specifications/drawings, there will be Consequent delay in delivery of the item. Cost implication due to Changes effected will be extra as mutually agreed.';

export const FALLBACK_LEADS = [{'Sr':1,'Company Name':'Example Handling Ltd','Product Type':'Jib Crane','Contact Person':'Demo Buyer','Email':'buyer@example.invalid','Expected Order Value':18000}];
export const HISTORICAL_QUOTES_CATALOG = [];
function extractNumber(str, fallback = 0) {
  const m = String(str || '').match(/[\d.]+/);
  return m ? Number(m[0]) : fallback;
}


export function findMatchingQuotations(params, savedQuotes = []) {
  const targetType = params.productType || '';
  const targetCap = Number(params.capacity) || 0;
  const targetSpan = Number(params.span) || 0;
  const targetHol = Number(params.hol) || 0;
  const targetHoist = (params.hoistMake || '').toLowerCase();


  const normalizedSaved = (savedQuotes || []).map((q) => {
    let specs = [];
    try {
      const saved = JSON.parse(q.technicalSpecsJson || '[]');
      const primary = Array.isArray(saved) ? saved : saved?.specs;
      specs = Array.isArray(primary) ? primary.filter(row => row && typeof row === 'object') : [];
    } catch {
      specs = [];
    }
    const specText = specs.map((s) => `${s.key}:${s.value}`).join(' | ');
    const spanSpec = specs.find((s) => /span/i.test(s.key))?.value || '';
    const capSpec = specs.find((s) => /type|capacity|swl/i.test(s.key))?.value || '';
    const hoistSpec = specs.find((s) => /hoist make/i.test(s.key))?.value || '';

    const spanParts = String(spanSpec).split('|');
    const parsedSpan = extractNumber(spanParts[0], 0);
    const parsedHol = spanParts[1] ? extractNumber(spanParts[1], 0) : extractNumber(specs.find((s) => /hol|lift/i.test(s.key))?.value, 0);
    const parsedCap = extractNumber(capSpec, 0);
    const firstItem = (q.items || [])[0];

    return {
      refNo: q.quoteNumber,
      customer: q.customerName,
      date: q.quoteDate,
      productType: q.productType,
      capacity: parsedCap,
      span: parsedSpan,
      hol: parsedHol,
      hoistMake: /carl/i.test(hoistSpec) ? 'Carlstahl' : 'DemoWorks',
      craneUnitPrice: firstItem ? firstItem.unitPrice : q.subtotal,
      projectCost: q.subtotal,
      items: q.items,
      technicalSpecsJson: q.technicalSpecsJson,
      source: 'ERP Saved DB',
      rawSpecHint: specText
    };
  });

  const pool = [...normalizedSaved, ...HISTORICAL_QUOTES_CATALOG];

  return pool
    .map((entry) => {
      let score = 0;


      if (entry.productType === targetType) {
        score += 35;
      } else if (
        (entry.productType || '').includes('EOT') &&
        targetType.includes('EOT')
      ) {
        score += 10;
      }


      if (entry.capacity && targetCap) {
        const capDiff = Math.abs(entry.capacity - targetCap);
        if (capDiff === 0) score += 30;
        else if (capDiff <= 2.5) score += 18;
        else if (capDiff <= 5) score += 8;
      }


      if (entry.span && targetSpan) {
        const spanDiff = Math.abs(entry.span - targetSpan);
        if (spanDiff === 0) score += 20;
        else if (spanDiff <= 2) score += 14;
        else if (spanDiff <= 5) score += 8;
      }


      if (entry.hol && targetHol) {
        const holDiff = Math.abs(entry.hol - targetHol);
        if (holDiff === 0) score += 10;
        else if (holDiff <= 1.5) score += 6;
      }


      if (entry.hoistMake && targetHoist && entry.hoistMake.toLowerCase().includes(targetHoist)) {
        score += 5;
      }

      return {
        ...entry,
        matchScore: Math.min(100, score),
        isExact: score >= 95
      };
    })
    .filter((e) => e.matchScore >= 45)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);
}

export const PRODUCT_SHORT_CODES = {
  'Single Girder EOT (SGEOT)': 'SGEOT',
  'Double Girder EOT (DGEOT)': 'DG EOT',
  'Jib Crane': 'JC',
  'Gantry / Goliath Crane': 'GANTRY',
  'Underslung Crane': 'UC',
  'Electric Wire Rope Hoist': 'WRH',
  'Electric Chain Hoist': 'CH',
  'KBK / LCS Crane': 'KBK',
  'Goods Lift': 'GL',
  'Other / Custom Requirement': 'MISC'
};

export function formatMalgudiQuoteNo({
  seqNo = 610,
  revNo = 0,
  customerName = '',
  productType = 'Single Girder EOT (SGEOT)',
  capacity = '',
  dateStr = ''
}) {
  const cleanCust = (customerName || 'CUSTOMER')
    .toUpperCase()
    .replace(/\b(PVT\.?|LTD\.?|PRIVATE|LIMITED|INDIA|SYSTEMS?)\b/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ') || 'CUSTOMER';

  const prodCode = PRODUCT_SHORT_CODES[productType] || 'EOT';
  const capVal = Number(capacity);
  const capLabel = capVal > 0 ? (capVal < 1 ? `${Math.round(capVal * 1000)}KG` : `${capVal}T`)
    : capacity === 0 || capacity === '0' ? 'NA' : '';

  const d = dateStr ? new Date(dateStr) : new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = isNaN(d.getTime())
    ? '4-Dec-26'
    : `${d.getDate()}-${months[d.getMonth()]}-${String(d.getFullYear()).slice(-2)}`;

  const revPart = revNo > 0 ? `-R${revNo}` : '';
  return [`${seqNo}${revPart}`, cleanCust, prodCode, capLabel, fmtDate].filter(Boolean).join('-');
}

export function parseCapacityTon(text, fallback = 5) {
  const str = String(text || '');

  const kgMatch = str.match(/([\d.]+)\s*kg/i);
  if (kgMatch) {
    const kg = Number(kgMatch[1]);
    if (kg > 0) return Number((kg / 1000).toFixed(3));
  }

  const tonMatch = str.match(/(?:SWL[:\s]*)?([\d.]+)\s*(?:MT|TONS?|T)\b/i) || str.match(/SWL[:\s]*([\d.]+)/i);
  if (tonMatch) {
    const t = Number(tonMatch[1]);
    if (t > 0 && t <= 100) return t;
  }
  return fallback;
}

export function buildHoistSpecs({
  isChainHoist = false,
  capacity = 3,
  hol = 6,
  hoistMake = 'Carlstahl',
  flangeWidth = 'Confirm while PO release'
}) {
  const cap = Number(capacity) || 3;
  const lift = Number(hol) || 6;
  const flangeLabel = String(flangeWidth || '').trim() || 'Confirm while PO release';
  const nearestCap = [1, 2, 3, 5, 7.5, 10, 15].reduce((prev, curr) =>
    Math.abs(curr - cap) < Math.abs(prev - cap) ? curr : prev
  );
  const motorSpec = MOTOR_RATINGS[nearestCap] || MOTOR_RATINGS[3];
  const makeLabel = hoistMake === 'Carlstahl' ? 'Carlstahl Craftsman' : 'DemoWorks';

  let modelNo = '';
  if (isChainHoist) {
    modelNo = cap <= 1 ? 'CA2010-1-100-C' : cap <= 2 ? 'CA2020-2-100-C' : `CA20${Math.round(cap * 10)}`;
  } else {
    const clhMap = { 1: 'CLH 01', 2: 'CLH 02', 3: 'CLH 03', 5: 'CLH 05', 7.5: 'CLH 07', 10: 'CLH 10', 15: 'CLH 11' };
    modelNo = hoistMake === 'Carlstahl'
      ? (clhMap[nearestCap] || 'CLH 03')
      : `MA-${cap}T-WR`;
  }

  const weightKg = isChainHoist ? (cap <= 1 ? 79 : 115) : (cap <= 1 ? 270 : cap <= 2 ? 375 : cap <= 3 ? 405 : cap <= 5 ? 520 : 950);
  const headroomMm = isChainHoist ? 598 : (cap <= 2 ? 520 : cap <= 3 ? 550 : cap <= 5 ? 600 : 720);

  return [
    { key: 'Make', value: makeLabel },
    { key: 'Model No.', value: modelNo },
    { key: 'Load Capacity (SWL)', value: `${Math.round(cap * 1000)} Kg (${cap} MT)` },
    { key: 'Height of Clear Lift', value: `${lift} Meters` },
    { key: 'Flange Width (Beam)', value: flangeLabel },
    { key: 'Lifting speed fast/slow', value: isChainHoist ? '8 / 2 m/min' : motorSpec.hoistSpeed },
    { key: 'Class of Duty (FEM / ISO)', value: '2m / M5' },
    { key: 'Head Room', value: `${headroomMm} mm` },
    { key: isChainHoist ? 'Chain' : 'Wire Rope', value: isChainHoist ? '7 x 21 (BS EN818-7) DAT Type' : `${motorSpec.rope}, 6x36 Steel Core` },
    { key: 'No. of Falls', value: isChainHoist ? (cap <= 1 ? '1' : '2') : '4/1 Reeving' },
    { key: 'Ambient Temp.', value: '-10°C to 50°C' },
    { key: 'Application', value: 'Indoor' },
    { key: 'Gear Box', value: 'Helical Gearbox (Oil Lubricated)' },
    { key: 'Hook', value: 'DIN 15401 – Single Shank Swivel Hook' },
    { key: 'Paint', value: 'Powder coated with Black & Red / RAL 1028' },
    { key: 'Over Travel Limit', value: 'Electrical Limit Switch (Upper & Lower)' },
    { key: 'Overload Protection', value: isChainHoist ? 'Mechanical Slipping Clutch' : 'Mechanical with Disc Springs / Overload Relay' },
    { key: 'Connectors', value: 'Plug In type for Pendant and Input Supply' },
    { key: 'Hoist Weight', value: `${weightKg} Kg` },
    { key: 'Lifting motor power', value: isChainHoist ? '1.5 / 0.37 kW' : motorSpec.hoistKw },
    { key: 'Control Supply', value: 'Contactor - 24 Volts AC' },
    { key: 'Power Supply', value: '415±10% Volts, 3 Phase, 50±5% Hz, AC Supply' },
    { key: 'Motor Enclosure', value: 'IP 55' },
    { key: 'Hoist Brake Type', value: 'Electromagnetic Disc Brake – DC' },
    { key: 'Cross Travel Type', value: 'Motorized Monorail Trolley (VFD Controlled)' },
    { key: 'Travel speed fast/slow', value: '20 / 5 m/min (or 25 / 6 m/min)' },
    { key: 'Travel motor power', value: isChainHoist ? '0.37 / 0.09 kW' : motorSpec.ctKw },
    { key: 'Travel Brake Type', value: 'Electromagnetic Disc Brake – DC' },
    { key: 'Additional Limit Switch', value: 'Rotary Limit Switch (Optional)' }
  ];
}

export function buildHoistLineItems({
  isChainHoist = false,
  capacity = 3,
  hol = 6,
  qty = 1,
  hoistMake = 'Carlstahl',
  flangeWidth = 'Confirm while PO release'
}) {
  const cap = Number(capacity) || 3;
  const lift = Number(hol) || 6;
  const flangeLabel = String(flangeWidth || '').trim() || 'Confirm while PO release';
  const nearestCap = [1, 2, 3, 5, 7.5, 10, 15].reduce((prev, curr) =>
    Math.abs(curr - cap) < Math.abs(prev - cap) ? curr : prev
  );
  const holBucket = lift <= 6 ? 6 : lift <= 9 ? 9 : 12;
  const basePrice = isChainHoist
    ? Math.round(95000 + cap * 35000 + lift * 3000)
    : (HOIST_CATALOG[hoistMake]?.[nearestCap]?.[holBucket] || 500);

  return [
    {
      itemName: `Supply of ${cap}T ${isChainHoist ? 'Electric Chain Hoist' : 'Electric Wire Rope Hoist'} (${hoistMake})`,
      description: `SWL: ${cap} MT | HOL: ${lift}m | Flange: ${flangeLabel} | Motorized Trolley | VFD Panel & Pendant`,
      quantity: Number(qty) || 1,
      unit: 'NOS',
      unitPrice: basePrice
    },
    {
      itemName: 'C-Track Festooning & Power Cable',
      description: 'Flexible flat cable with trolleys & end clamps',
      quantity: 1,
      unit: 'LOT',
      unitPrice: 100
    }
  ];
}
