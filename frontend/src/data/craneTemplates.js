import {
  CARLSTAHL_HOIST_DATA,
  DEFAULT_MASTER_RATES,
  computeEotCostingMaster,
  getEotPlateDimensions
} from './eotCostingMaster.js';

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
  'LCS Crane',
  'Goods Lift',
  'Service',
  'Other / Custom Requirement'
];

// Official Malgudi Cranes & Equipments Pvt. Ltd. Costing Catalogs (from SGEOT/DGEOT Excel)
export const WHEEL_BLOCK_CATALOG = {
  125: { code: 'CRWB 125', malgudi: 96000, carlstahl: 116865 },
  160: { code: 'CRWB 160', malgudi: 118000, carlstahl: 153300 },
  200: { code: 'CRWB 200', malgudi: 146000, carlstahl: 210000 },
  250: { code: 'CRWB 250', malgudi: 180000, carlstahl: 276780 },
  320: { code: 'CRWB 320', malgudi: 244000, carlstahl: 371700 },
  400: { code: 'CRWB 400', malgudi: 326000, carlstahl: 549780 }
};

export const GANTRY_ISMB_RATES = {
  'ISMB 150': 2134,
  'ISMB 200': 3007,
  'ISMB 250': 4268,
  'ISMB 300': 4559,
  'ISMB 350': 5723,
  'ISMB 400': 6790,
  'ISMB 450': 7857,
  'ISMB 500': 9312,
  'ISMB 550': 11155,
  'ISMB 600': 12998
};

export const RAIL_RATES = {
  '40x30 Square Bar': 1500,
  '40x32 Square Bar': 1500,
  '40x40 Square Bar': 1800,
  '50x30 Square Bar': 1500,
  '50x40 Square Bar': 1900,
  '50x50 Square Bar': 2500
};

export const BUSBAR_RATES = {
  'Silver Line (125A GI Shrouded)': 1800,
  'Safe Lane (125A GI Shrouded)': 1500,
  'Crane Kit NBM (125A)': 1500,
  'Aluminium 200A (Shrouded)': 3500
};

// Hoist Price Matrix by Capacity (MT) and HOL (m)
export const HOIST_CATALOG = {
  Malgudi: {
    1: { 6: 140000, 9: 148000, 12: 156000 },
    2: { 6: 155000, 9: 165000, 12: 175000 },
    3: { 6: 160000, 9: 170000, 12: 180000 },
    5: { 6: 195000, 9: 207000, 12: 219000 },
    7.5: { 6: 255000, 9: 270000, 12: 285000 },
    10: { 6: 355000, 9: 370000, 12: 385000 },
    15: { 6: 540000, 9: 565000, 12: 590000 }
  },
  Carlstahl: {
    1: { 6: 326326, 9: 335251, 12: 353101 },
    2: { 6: 344088, 9: 353013, 12: 370863 },
    3: { 6: 373425, 9: 382350, 12: 400200 },
    5: { 6: 457447, 9: 466372, 12: 484222 },
    7.5: { 6: 744737, 9: 753662, 12: 771512 },
    10: { 6: 809034, 9: 817959, 12: 835809 },
    15: { 6: 1278767, 9: 1305542, 12: 1305542 }
  }
};

export const MALGUDI_SG_HOIST_SPECS = {
  1: { model: 'UMH-H-ND-01 / ICB-01', hoistKw: '1.1 kW - 1 No.', hoistSpeed: '3.6 / 4 Mtr/Min', ctKw: '0.18 / 0.37 kW - 1 No.', ctSpeed: '15 Mtr/Min', rope: '6 mm, 6x19 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 80 mm Single Flange (4 Nos.)' },
  2: { model: 'UMH-H-ND-02 / ICB-02', hoistKw: '2.2 kW - 1 No.', hoistSpeed: '4 Mtr/Min', ctKw: '0.37 kW - 1 No.', ctSpeed: '15 Mtr/Min', rope: '8 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 100 mm Single Flange (4 Nos.)' },
  3: { model: 'UMH-H-ND-03 / ICB-03', hoistKw: '3.0 kW - 1 No.', hoistSpeed: '4 Mtr/Min', ctKw: '0.37 kW - 1 No.', ctSpeed: '15 Mtr/Min', rope: '8 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 100 mm Single Flange (4 Nos.)' },
  5: { model: 'UMH-H-ND-05 / ICB-05', hoistKw: '4.0 kW - 1 No.', hoistSpeed: '3.75 Mtr/Min', ctKw: '0.55 kW - 1 No.', ctSpeed: '15 Mtr/Min', rope: '10 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 125 mm Single Flange (4 Nos.)' },
  7.5: { model: 'UMH-H-ND-08 / ICB-08', hoistKw: '5.5 kW - 1 No.', hoistSpeed: '3.5 Mtr/Min', ctKw: '0.55 kW - 1 No.', ctSpeed: '15 Mtr/Min', rope: '12 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 160 mm Single Flange (4 Nos.)' },
  10: { model: 'UMH-H-ND-10 / ICB-10', hoistKw: '7.5 kW - 1 No.', hoistSpeed: '3.5 Mtr/Min', ctKw: '0.37 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '14 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 160 mm Single Flange (4 Nos.)' },
  12.5: { model: 'UMH-H-ND-12.5 / ICB-12.5', hoistKw: '9.2 kW - 1 No.', hoistSpeed: '3.5 Mtr/Min', ctKw: '0.55 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '16 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 160 mm Single Flange (4 Nos.)' },
  15: { model: 'UMH-H-ND-15 / ICB-15', hoistKw: '11.0 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '0.75 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '18 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 160 mm Single Flange (4 Nos.)' },
  20: { model: 'UMH-H-ND-20 / ICB-20', hoistKw: '15.0 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '0.75 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '18 mm, 6x36 Steel Core', falls: '6 Falls (1/6)', ctWheel: 'Dia. 200 mm Single Flange (4 Nos.)' }
};

export const MALGUDI_DG_HOIST_SPECS = {
  2: { model: 'UMH-T-ND-02 / ICB-02', hoistKw: '2.2 kW - 1 No.', hoistSpeed: '4 Mtr/Min', ctKw: '0.18 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '8 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 100 mm Double Flange (4 Nos.)' },
  3: { model: 'UMH-T-ND-03 / ICB-03', hoistKw: '3.0 kW - 1 No.', hoistSpeed: '4 Mtr/Min', ctKw: '0.18 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '8 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 100 mm Double Flange (4 Nos.)' },
  5: { model: 'UMH-T-ND-05 / ICB-05', hoistKw: '4.0 kW - 1 No.', hoistSpeed: '3.75 / 4 Mtr/Min', ctKw: '0.37 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '10 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 130 mm Double Flange (4 Nos.)' },
  7.5: { model: 'UMH-T-ND-08 / ICB-08', hoistKw: '5.5 kW - 1 No.', hoistSpeed: '3.5 Mtr/Min', ctKw: '0.37 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '12 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 130 mm Double Flange (4 Nos.)' },
  10: { model: 'UMH-T-ND-10 / ICB-10', hoistKw: '7.5 kW - 1 No.', hoistSpeed: '3.5 Mtr/Min', ctKw: '0.37 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '14 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 130 mm Double Flange (4 Nos.)' },
  12.5: { model: 'UMH-T-ND-12.5', hoistKw: '9.2 kW - 1 No.', hoistSpeed: '3.5 Mtr/Min', ctKw: '0.55 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '16 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 160 mm Double Flange (4 Nos.)' },
  15: { model: 'UMH-T-ND-15', hoistKw: '11.0 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '0.75 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '18 mm, 6x36 Steel Core', falls: '4 Falls (1/4)', ctWheel: 'Dia. 160 mm Double Flange (4 Nos.)' },
  20: { model: 'UMH-T-ND-20', hoistKw: '15.0 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '0.75 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '18 mm, 6x36 Steel Core', falls: '6 Falls (1/6)', ctWheel: 'Dia. 200 mm Double Flange (4 Nos.)' },
  25: { model: 'UMH-T-ND-25', hoistKw: '18.5 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '1.1 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '20 mm, 6x36 Steel Core', falls: '7 Falls (1/6)', ctWheel: 'Dia. 250 mm Double Flange L Type (4 Nos.)' },
  30: { model: 'UMH-T-ND-30', hoistKw: '22.0 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '1.1 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '18 mm, 6x36 Steel Core', falls: '8 Falls (1/8)', ctWheel: 'Dia. 250 mm Double Flange L Type (4 Nos.)' },
  40: { model: 'UMH-T-ND-40', hoistKw: '30.0 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '1.5 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '20 mm, 6x36 Steel Core', falls: '8 Falls (1/8)', ctWheel: 'Dia. 320 mm Double Flange L Type (4 Nos.)' },
  50: { model: 'UMH-T-ND-50', hoistKw: '37.0 kW - 1 No.', hoistSpeed: '3.25 Mtr/Min', ctKw: '1.5 kW - 2 Nos.', ctSpeed: '15 Mtr/Min', rope: '22 mm, 6x36 Steel Core', falls: '8 Falls (1/8)', ctWheel: 'Dia. 400 mm Double Flange L Type (4 Nos.)' }
};

export const MOTOR_RATINGS = {
  1: { hoistKw: '1.5 kW', hoistSpeed: '5 / 1.25 m/min', ctKw: '0.25 kW x 1', ltKw: '0.37 kW x 2', rope: '6.5 mm', wheelDia: 125 },
  2: { hoistKw: '3.0 kW', hoistSpeed: '1.25 ~ 5 m/min Micro VFD', ctKw: '0.37 kW x 1', ltKw: '0.37 kW x 2', rope: '6.5 mm', wheelDia: 125 },
  3: { hoistKw: '3.0 kW', hoistSpeed: '1.25 ~ 5 m/min Micro VFD', ctKw: '0.37 kW x 1', ltKw: '0.37 kW x 2', rope: '8.0 mm', wheelDia: 125 },
  5: { hoistKw: '4.0 kW', hoistSpeed: '1.0 ~ 4.0 m/min Micro VFD', ctKw: '0.37 kW x 2', ltKw: '0.37 kW x 2', rope: '8.0 mm', wheelDia: 160 },
  7.5: { hoistKw: '5.5 kW', hoistSpeed: '1.2 ~ 4.5 m/min Micro VFD', ctKw: '0.55 kW x 2', ltKw: '0.75 kW x 2', rope: '10.0 mm', wheelDia: 160 },
  10: { hoistKw: '7.5 / 9.2 kW', hoistSpeed: '1.2 ~ 4.7 m/min Micro VFD', ctKw: '0.55 kW x 2', ltKw: '0.75 kW x 2', rope: '11 / 14 mm', wheelDia: 200 },
  15: { hoistKw: '9.2 / 11 kW', hoistSpeed: '1.2 ~ 4.7 m/min Micro VFD', ctKw: '0.55 kW x 2', ltKw: '1.5 kW x 2', rope: '14.0 mm', wheelDia: 250 }
};

/**
 * Calculates SGEOT or DGEOT Crane & Project Costing using Malgudi's Excel engineering formulas
 */
function getMalgudiHoistSpec(isDoubleGirder, capacity) {
  const table = isDoubleGirder ? MALGUDI_DG_HOIST_SPECS : MALGUDI_SG_HOIST_SPECS;
  const capacities = Object.keys(table).map(Number).sort((a, b) => a - b);
  const modelCapacity = capacities.find((value) => value >= capacity) ?? capacities.at(-1);
  return table[modelCapacity];
}

export function getEotHoistPricing({ isDoubleGirder, capacity, hol, hoistMake }) {
  const cap = Number(capacity) || 5;
  const lift = Number(hol) || 6;
  const master = computeEotCostingMaster({
    craneType: isDoubleGirder ? 'DG EOT' : 'SG EOT',
    capacity: cap,
    span: 10,
    hol: lift,
    hoistMake: hoistMake || 'Malgudi',
    noOfCranes: 1
  });
  return {
    model: master.hoist.model,
    rateCapacity: cap,
    rateLift: master.hoist.appliedHol,
    unitPrice: master.hoist.hoistPriceUsed
  };
}

// An omitted panel choice follows capacity. A deliberate exclusion is stored as "none".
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
  profitMarginPct = 35,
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
  const typeLabel = isDoubleGirder ? 'DG EOT' : 'SG EOT';

  const inputMargin = Number(profitMarginPct);
  const marginPct = profitMarginPct === '' || profitMarginPct == null || !Number.isFinite(inputMargin)
    ? DEFAULT_MASTER_RATES.profitMarginPct
    : inputMargin;

  // Apply only explicit admin deltas over default rate-sheet baseline so Master Excel rates remain intact by default
  const defaultSheetSteel = { steelMaterial: 65, fabricationLabour: 25, shotBlasting: 8, steelTransport: 2 };
  const matDelta = getRate('steelMaterial', 65) - defaultSheetSteel.steelMaterial;
  const labDelta = getRate('fabricationLabour', 25) - defaultSheetSteel.fabricationLabour;
  const shotDelta = getRate('shotBlasting', 8) - defaultSheetSteel.shotBlasting;
  const trpDelta = getRate('steelTransport', 2) - defaultSheetSteel.steelTransport;

  const applySteelDelta = (band) => ({
    material: Math.max(0, band.material + matDelta),
    labour: Math.max(0, band.labour + labDelta),
    shot: Math.max(0, band.shot + shotDelta),
    transport: Math.max(0, band.transport + trpDelta)
  });

  const plates = getEotPlateDimensions(typeLabel, cap, sp, plateOverrides);
  const masterRates = {
    ...DEFAULT_MASTER_RATES,
    profitMarginPct: marginPct,
    sgGirder: applySteelDelta(DEFAULT_MASTER_RATES.sgGirder),
    sgPlatform: applySteelDelta(DEFAULT_MASTER_RATES.sgPlatform),
    sgEndCarriage: applySteelDelta(DEFAULT_MASTER_RATES.sgEndCarriage),
    dgGirder: applySteelDelta(DEFAULT_MASTER_RATES.dgGirder),
    dgPlatform: applySteelDelta(DEFAULT_MASTER_RATES.dgPlatform),
    dgEndCarriage: applySteelDelta(DEFAULT_MASTER_RATES.dgEndCarriage)
  };

  const master = computeEotCostingMaster({
    craneType: typeLabel,
    capacity: cap,
    span: sp,
    hol: lift,
    runwayLength: bay,
    noOfCranes: craneQty,
    hoistMake: hoistMake || 'Malgudi',
    wheelBlockMake: hoistMake || 'Malgudi',
    gantryIsmb: gantrySection,
    railSize: railSection,
    busbarMake,
    overrideFlangeW: plates.dimensions?.topWidth,
    overrideTopThk: plates.dimensions?.topThickness,
    overrideBotThk: plates.dimensions?.bottomThickness,
    overrideWebH: plates.dimensions?.webHeight,
    overrideWebThk: plates.dimensions?.webThickness
  }, masterRates);

  // 1-3. Structural Fabrication, Platform, End Carriage, Hoist & Wheel Block from updated Master Engine
  const girderCost = master.girder.cost;
  const platformCost = master.platform.cost;
  const endCarriageCost = master.endCarriage.cost + master.endCarriage.machiningCost;
  const hoistCost = master.hoist.hoistPriceUsed;
  const wheelBlockCost = master.wheelBlock.price + master.wheelBlock.ltWheelMachiningCost;
  const wbDia = Number(String(master.wheelBlock.size || '160').replace(/\D+/g, '')) || 160;
  const rateCapacity = [1, 2, 3, 5, 7.5, 10, 15].reduce((nearest, option) =>
    Math.abs(option - cap) < Math.abs(nearest - cap) ? option : nearest
  );
  const motorSpec = MOTOR_RATINGS[rateCapacity] || MOTOR_RATINGS[5];

  // 4. Electricals, VFD Panel & Safety (honoring quotation scope toggles & admin rate sheet overrides)
  const panel = eotPanelChoice(isDoubleGirder, cap, panelChoice);
  const defaultPanelCost = panel === 'vfdPanelDg'
    ? (hoistMake === 'Carlstahl' && isDoubleGirder ? 165000 : 165000)
    : 95000;
  const vfdPanelCost = panel === 'none' ? 0 : getRate(panel, defaultPanelCost);
  const limitsPendantCost = limitsPendant ? getRate('limitsPendant', DEFAULT_MASTER_RATES.limitSwitchesPendant) : 0;
  const festoonCableCost = festoonCable
    ? sp * getRate('festoonCable', DEFAULT_MASTER_RATES.cablePerM + DEFAULT_MASTER_RATES.cableTrackPerM)
    : 0;
  const currentCollectorCost = currentCollector ? getRate('currentCollector', DEFAULT_MASTER_RATES.currentCollector) : 0;
  const loadCellCost = includeLoadCell ? getRate('loadCell', DEFAULT_MASTER_RATES.loadCellRate) : 0;
  const rrcCost = includeRrc ? getRate('rrc', DEFAULT_MASTER_RATES.rrcRate) : 0;
  const antiCollisionCost = includeAntiCollision ? getRate('antiCollision', DEFAULT_MASTER_RATES.antiCollisionRate) : 0;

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

  const craneUnitSellingPrice = Math.round(rawCraneCost * (1 + marginPct / 100));
  const craneWeightTon = master.summary.totalCraneWeightTon;
  const wheelLoadTon = master.summary.wheelLoadTon;

  // 5. Runway / Gantry / Busbar / Rail / I&C
  const runwayRailMtrs = bay * 2;
  const gantryRate = GANTRY_ISMB_RATES[gantrySection] || 5723;
  const railRate = RAIL_RATES[railSection] || 1900;
  const busbarRate = BUSBAR_RATES[busbarMake] || 1800;

  const lineItems = [
    {
      itemName: `Design, Manufacturing and Supply of ${isDoubleGirder ? 'Double' : 'Single'} Girder EOT Crane (${cap}T)`,
      description: `Span: ${sp}m | HOL: ${lift}m${bay > 0 ? ` | Bay: ${bay}m` : ''} | ${hoistMake} Hoist`,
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

  const busbarAmps = busbarMake.match(/\d+A/)?.[0] || '125A';
  const busbarMetal = /alumin/i.test(busbarMake) ? 'Aluminium' : 'GI';
  const suppliesBusbar = includeBusbar && bay > 0;
  const suppliesRail = includeRail && bay > 0;
  if (suppliesBusbar) {
    lineItems.push({
      itemName: `Supply of Shrouded Bus Bar ${busbarAmps} (${busbarMake.split(' ')[0]})`,
      description: `4-Pole ${busbarMetal} Shrouded DSL Bus Bar along ${bay}m bay`,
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
    unitPrice: isDoubleGirder ? getRate('icDgeot', 125000) : getRate('icSgeot', 75000)
  });

  if (transportSite) lineItems.push({
    itemName: 'Transportation Charges',
    description: 'Ex-Works Bhosari Pune to Customer Site',
    quantity: 1,
    unit: 'LOT',
    unitPrice: getRate('transportSite', 30000)
  });

  const malgudiSpec = getMalgudiHoistSpec(isDoubleGirder, cap);
  const isMalgudi = hoistMake !== 'Carlstahl';

  const specs = isMalgudi && malgudiSpec
    ? [
        { key: 'Crane Type', value: `${isDoubleGirder ? 'DG EOT' : 'SG EOT'} CRANE OF ${cap} MT` },
        { key: 'Design Standard', value: 'IS:3177, IS:3938 & IS:807 (Class II / M5)' },
        { key: 'Span / Height of Lift', value: `${sp} Mtr Span | ${lift} Mtr HOL` },
        { key: 'Bay Length / Location', value: `${bay > 0 ? `${bay} Mtr` : 'Existing'} | Indoor (Ambient Temp. 50°C)` },
        { key: 'Hoist Make & Model', value: `Malgudi Make (${malgudiSpec.model})` },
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

export const isModularCrane = (type) => type === 'LCS Crane' || type === 'KBK / LCS Crane';

const modularCraneSpecs = (craneType) => [
  { key: 'Type of Crane', value: craneType },
  { key: 'Crane Capacity (SWL)', value: '' },
  { key: 'Hoist Make', value: 'Malgudi' },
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
      { itemName: 'Design, Manufacturing & Supply of Pillar Mounted Jib Crane', description: 'Tubular column, slewing bearing assembly, arm & electric hoist', quantity: 1, unit: 'NOS', unitPrice: 950000 },
      { itemName: 'Installation & Commissioning', description: 'Anchor bolt template, erection & load test', quantity: 1, unit: 'JOB', unitPrice: 65000 },
      { itemName: 'Transportation', description: 'Ex-Works Pune to Site', quantity: 1, unit: 'LOT', unitPrice: 5000 }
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
      { itemName: 'Design, Manufacturing & Supply of Gantry Crane', description: 'Box girder, A-frame legs, end carriages & wire rope hoist', quantity: 1, unit: 'SET', unitPrice: 1850000 },
      { itemName: 'Cable Reeling Drum & Rail', description: 'Spring/Motorized cable reel + ground rail', quantity: 1, unit: 'SET', unitPrice: 110000 },
      { itemName: 'Erection & Commissioning', description: 'Site assembly, alignment & load testing', quantity: 1, unit: 'JOB', unitPrice: 120000 }
    ]
  },
  'Underslung Crane': {
    defaultSubject: 'Offer for supply of Underslung EOT Crane',
    specs: [
      { key: 'Crane Type', value: 'Single Girder Underslung Crane (IS 3177)' },
      { key: 'Safe Working Load (SWL)', value: '2 MT (2000 kg)' },
      { key: 'Hoist Make', value: 'Carl Stahl Craftsman / Malgudi' },
      { key: 'Suspension', value: 'Suspended from existing roof truss / portal I-beams' },
      { key: 'Control', value: 'Pendant Push Button with VFD Smooth Start/Stop' }
    ],
    defaultItems: [
      { itemName: 'Design, Manufacturing & Supply of Underslung Crane', description: 'Bridge girder, underslung end carriages & hoist unit', quantity: 1, unit: 'NOS', unitPrice: 780000 },
      { itemName: 'Installation & Commissioning', description: 'Erection & load test', quantity: 1, unit: 'JOB', unitPrice: 55000 }
    ]
  },
  'Electric Wire Rope Hoist': {
    defaultSubject: 'Offer for supply of Electric Wire Rope Hoist (Carlstahl / Malgudi)',
    specs: [
      { key: 'Hoist Type', value: 'Electric Wire Rope Hoist — IS 3938 (Single Girder / Monorail)' },
      { key: 'Make / Series', value: 'Carl Stahl Craftsman (CLH) / Malgudi (UMH-H-ICB)' },
      { key: 'Safe Working Load (SWL)', value: '2000 kg (2 Ton)' },
      { key: 'Height of Lift (HOL)', value: '6.0 / 9.0 Meters' },
      { key: 'Hoisting / CT Speed', value: '4.0 / 1.0 m/min | CT: 15~20 m/min (Fuji VFD)' },
      { key: 'Trolley', value: 'Motorized Monorail Trolley (ISMB 200-350)' }
    ],
    defaultItems: [
      { itemName: 'Supply of Electric Wire Rope Hoist with Motorized Trolley', description: 'Complete with wire rope, hook block, VFD panel & pendant', quantity: 1, unit: 'NOS', unitPrice: 344088 }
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
      { itemName: 'Supply of Electric Chain Hoist (1T, 6m Lift)', description: 'With load chain, chain bag, pendant & motorized/manual trolley', quantity: 1, unit: 'NOS', unitPrice: 125000 }
    ]
  },
  'LCS Crane': {
    defaultSubject: 'Supply of LCS System and Support Structure',
    specs: modularCraneSpecs('LCS Rail System'),
    defaultItems: [
      { itemName: 'Supply of LCS Crane', description: '', quantity: 1, unit: 'SET', unitPrice: 0 }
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
      { itemName: 'Design, Manufacturing & Supply of Goods Lift', description: 'Guide mast, cage, hoist drive & floor interlocks', quantity: 1, unit: 'SET', unitPrice: 980000 },
      { itemName: 'Installation & Commissioning', description: 'Erection & safety testing', quantity: 1, unit: 'JOB', unitPrice: 95000 }
    ]
  },
  'Service': {
    defaultSubject: 'Service quotation',
    specs: [],
    defaultItems: [{ itemName: 'Service charges', description: '', quantity: 1, unit: 'JOB', unitPrice: 0 }]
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
      { itemName: 'Supply of Custom Equipment / Spares', description: 'As per technical specification', quantity: 1, unit: 'NOS', unitPrice: 0 }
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

export const FALLBACK_LEADS = [
  {
    Sr: 608,
    Date: '2026-11-30',
    'Company Name': 'APEX HEAVY ENGINEERING',
    Location: 'Pune',
    State: 'Maharashtra',
    'Product Type': 'Single Girder EOT (SGEOT)',
    'Lead Owner': 'SALES_1',
    'Inquiry Status': 'Quotation Sent',
    'Contact Person': 'Aarav Mehta',
    Phone: '90000 00101',
    Email: 'aarav@apex-demo.example',
    'Expected Order Value': 2450000,
    Remarks: '10T SGEOT x 18m Span, 9m HOL, 35m Bay'
  },
  {
    Sr: 607,
    Date: '2026-11-30',
    'Company Name': 'ZENITH LOGISTICS LTD',
    Location: 'Bengaluru',
    State: 'Karnataka',
    'Product Type': 'Double Girder EOT (DGEOT)',
    'Lead Owner': 'SALES_2',
    'Inquiry Status': 'Quotation Sent',
    'Contact Person': 'Neha Rao',
    Phone: '90000 00102',
    Email: 'neha@zenith-demo.example',
    'Expected Order Value': 6850000,
    Remarks: '25T DGEOT x 22m Span, 12m HOL'
  },
  {
    Sr: 606,
    Date: '2026-12-02',
    'Company Name': 'VANGUARD STEELWORKS',
    Location: 'Chennai',
    State: 'Tamil Nadu',
    'Product Type': 'Double Girder EOT (DGEOT)',
    'Lead Owner': 'SALES TEAM',
    'Inquiry Status': 'Inquiry',
    'Contact Person': 'Rohan Kulkarni',
    Phone: '90000 00103',
    Email: 'rohan@vanguard-demo.example',
    'Expected Order Value': 4200000,
    Remarks: '15T DGEOT x 20m Span, 9m HOL'
  }
];

// Fictional Sample Quotations Reference Catalog (Demo Estimates Only)
export const HISTORICAL_QUOTES_CATALOG = [
  {
    refNo: 'DEMO-601-APEX-SGEOT-5T',
    customer: 'APEX HEAVY ENGINEERING',
    date: '2026-12-03',
    productType: 'Single Girder EOT (SGEOT)',
    capacity: 5,
    span: 16,
    hol: 9,
    bayLength: 35,
    hoistMake: 'Standard',
    craneUnitPrice: 1850000,
    projectCost: 2450000,
    source: 'Demo Catalog'
  },
  {
    refNo: 'DEMO-602-ZENITH-DGEOT-10T',
    customer: 'ZENITH LOGISTICS LTD',
    date: '2026-12-03',
    productType: 'Double Girder EOT (DGEOT)',
    capacity: 10,
    span: 16,
    hol: 9,
    bayLength: 35,
    hoistMake: 'Standard',
    craneUnitPrice: 2950000,
    projectCost: 3450000,
    source: 'Demo Catalog'
  },
  {
    refNo: 'DEMO-603-VANGUARD-DGEOT-10T',
    customer: 'VANGUARD STEELWORKS',
    date: '2026-12-03',
    productType: 'Double Girder EOT (DGEOT)',
    capacity: 10,
    span: 21.5,
    hol: 9,
    bayLength: 0,
    hoistMake: 'Standard',
    craneUnitPrice: 3550000,
    projectCost: 3820000,
    source: 'Demo Catalog'
  },
  {
    refNo: 'DEMO-604-ORION-SGEOT-10T',
    customer: 'ORION INFRASTRUCTURE',
    date: '2026-11-30',
    productType: 'Single Girder EOT (SGEOT)',
    capacity: 10,
    span: 26,
    hol: 9,
    bayLength: 40,
    hoistMake: 'Standard',
    craneUnitPrice: 2650000,
    projectCost: 4850000,
    source: 'Demo Catalog'
  },
  {
    refNo: 'DEMO-REF-COBALT-5T',
    customer: 'COBALT MANUFACTURING',
    date: '2026-10-15',
    productType: 'Single Girder EOT (SGEOT)',
    capacity: 5,
    span: 10,
    hol: 8.5,
    bayLength: 22,
    hoistMake: 'Standard',
    craneUnitPrice: 1200000,
    projectCost: 1450000,
    source: 'Demo Sample'
  },
  {
    refNo: 'DEMO-REF-NORTHSTAR-5T',
    customer: 'NORTHSTAR AUTOMOTIVE',
    date: '2026-10-20',
    productType: 'Single Girder EOT (SGEOT)',
    capacity: 5,
    span: 18.5,
    hol: 7.5,
    bayLength: 100,
    hoistMake: 'Standard',
    craneUnitPrice: 2100000,
    projectCost: 4200000,
    source: 'Demo Sample'
  },
  {
    refNo: 'DEMO-REF-MERIDIAN-10T',
    customer: 'MERIDIAN FORGE LTD',
    date: '2026-10-12',
    productType: 'Single Girder EOT (SGEOT)',
    capacity: 10,
    span: 18,
    hol: 6,
    bayLength: 60,
    hoistMake: 'Standard',
    craneUnitPrice: 2350000,
    projectCost: 2900000,
    source: 'Demo Sample'
  },
  {
    refNo: 'DEMO-REF-CRESTLINE-3T',
    customer: 'CRESTLINE METALS',
    date: '2026-10-18',
    productType: 'Single Girder EOT (SGEOT)',
    capacity: 3,
    span: 10,
    hol: 9,
    bayLength: 20,
    hoistMake: 'Standard',
    craneUnitPrice: 1320000,
    projectCost: 1550000,
    source: 'Demo Sample'
  },
  {
    refNo: 'DEMO-REF-HARBOR-DGEOT-15T',
    customer: 'HARBOR LOGISTICS HUB',
    date: '2026-11-05',
    productType: 'Double Girder EOT (DGEOT)',
    capacity: 15,
    span: 13,
    hol: 6.5,
    bayLength: 80,
    hoistMake: 'Standard',
    craneUnitPrice: 3100000,
    projectCost: 3550000,
    source: 'Demo Sample'
  },
  {
    refNo: 'DEMO-REF-SUMMIT-DGEOT-15T',
    customer: 'SUMMIT PORTS & TERMINALS',
    date: '2026-11-10',
    productType: 'Double Girder EOT (DGEOT)',
    capacity: 15,
    span: 15,
    hol: 9,
    bayLength: 75,
    hoistMake: 'Standard',
    craneUnitPrice: 3050000,
    projectCost: 4950000,
    source: 'Demo Sample'
  },
  {
    refNo: 'DEMO-REF-STERLING-DGEOT-10T',
    customer: 'STERLING FABRICATION',
    date: '2026-11-12',
    productType: 'Double Girder EOT (DGEOT)',
    capacity: 10,
    span: 24,
    hol: 8,
    bayLength: 30,
    hoistMake: 'Standard',
    craneUnitPrice: 3800000,
    projectCost: 4350000,
    source: 'Demo Sample'
  }
];

function extractNumber(str, fallback = 0) {
  const m = String(str || '').match(/[\d.]+/);
  return m ? Number(m[0]) : fallback;
}

/**
 * Finds matching earlier quotations from both MySQL saved quotes and Malgudi's historical archive
 * based on Product Type, Capacity, Span, HOL, and Hoist Make.
 */
export function findMatchingQuotations(params, savedQuotes = []) {
  const targetType = params.productType || '';
  const targetCap = Number(params.capacity) || 0;
  const targetSpan = Number(params.span) || 0;
  const targetHol = Number(params.hol) || 0;
  const targetHoist = (params.hoistMake || '').toLowerCase();

  // Normalize saved MySQL quotes into comparable records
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
      hoistMake: /carl/i.test(hoistSpec) ? 'Carlstahl' : 'Malgudi',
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

      // 1. Product Type match (35 pts)
      if (entry.productType === targetType) {
        score += 35;
      } else if (
        (entry.productType || '').includes('EOT') &&
        targetType.includes('EOT')
      ) {
        score += 10;
      }

      // 2. Capacity match (30 pts)
      if (entry.capacity && targetCap) {
        const capDiff = Math.abs(entry.capacity - targetCap);
        if (capDiff === 0) score += 30;
        else if (capDiff <= 2.5) score += 18;
        else if (capDiff <= 5) score += 8;
      }

      // 3. Span match (20 pts)
      if (entry.span && targetSpan) {
        const spanDiff = Math.abs(entry.span - targetSpan);
        if (spanDiff === 0) score += 20;
        else if (spanDiff <= 2) score += 14;
        else if (spanDiff <= 5) score += 8;
      }

      // 4. HOL match (10 pts)
      if (entry.hol && targetHol) {
        const holDiff = Math.abs(entry.hol - targetHol);
        if (holDiff === 0) score += 10;
        else if (holDiff <= 1.5) score += 6;
      }

      // 5. Hoist Make match (5 pts)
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
  'LCS Crane': 'LCS',
  'Goods Lift': 'GL',
  'Service': 'SVC',
  'Other / Custom Requirement': 'MISC'
};

export const SERVICE_QUOTATION_FORMATS = {
  CUSTOM: {
    code: 'SVC',
    label: 'General Service / Repair',
    subject: 'Offer for Crane Servicing & Repair Works',
    supplierScope: '1. Site inspection, fault diagnosis & skilled service technician deputation.\n2. Functional testing & operational safety verification post work completion.',
    customerScope: '1. Safe crane access, power isolation (LOTO) & work permit at site.\n2. Scissor lift / scaffolding if required above 6m working height.',
    paymentTerm: '100% within 15 days after service completion & submission of service report.',
    deliveryTerm: 'Technician deputation within 3–5 working days from PO.',
    items: [{ itemName: 'Service & Technician Charges', description: 'On-site inspection, servicing and testing charges', quantity: 1, unit: 'JOB', unitPrice: 0 }]
  },
  AMC: {
    code: 'AMC',
    label: 'Annual Maintenance Contract (AMC)',
    subject: 'Offer for Annual Maintenance Contract (AMC) of EOT Cranes & Hoists',
    supplierScope: '1. Scheduled preventive maintenance visits (Quarterly / Monthly as agreed) covering mechanical, structural, electrical & safety checks.\n2. Priority breakdown visit support during contract period.\n3. Detailed inspection & health check report after every visit.',
    customerScope: '1. Crane downtime & safe access permit during scheduled PM visits.\n2. Consumables, lubricants & replacement spares (if outside non-comprehensive AMC scope).',
    paymentTerm: '50% Advance along with PO, balance 50% after 6 months / quarterly pro-rata.',
    deliveryTerm: 'Contract effective immediately upon PO receipt for 12 months.',
    items: [{ itemName: 'Annual Maintenance Contract (AMC) — Preventive Visits', description: 'Quarterly preventive maintenance visits (4 visits/year) for EOT Crane / Hoist including mechanical & electrical check', quantity: 1, unit: 'YEAR', unitPrice: 0 }]
  },
  INSTALLATION: {
    code: 'INST',
    label: 'Installation & Commissioning',
    subject: 'Offer for Erection, Installation & Commissioning of Crane / Hoist',
    supplierScope: '1. Unloading coordination, mechanical assembly, girder/hoist erection & electrical wiring.\n2. Alignment, limit switch setting, no-load & load test commissioning.\n3. Handover & operator safety briefing.',
    customerScope: '1. Hydra / Mobile crane, forklift & scaffolding at site for erection.\n2. Test weights for load testing & 3-phase 415V power supply up to DSL/isolator.',
    paymentTerm: '50% Advance with PO, 50% upon successful commissioning & handover.',
    deliveryTerm: 'Mobilisation within 5–7 working days from site readiness confirmation.',
    items: [
      { itemName: 'Mechanical Erection & Alignment Charges', description: 'Erection, alignment and assembly of crane/hoist at site', quantity: 1, unit: 'JOB', unitPrice: 0 },
      { itemName: 'Electrical Wiring, Testing & Commissioning', description: 'Panel termination, limit switches, no-load & load test commissioning', quantity: 1, unit: 'JOB', unitPrice: 0 }
    ]
  },
  HEALTH_CHECKUP: {
    code: 'HC',
    label: 'Health Checkup & Safety Audit',
    subject: 'Offer for Crane Health Checkup, Safety Inspection & Audit',
    supplierScope: '1. Comprehensive mechanical, electrical & structural health audit as per IS 3177 / IS 807.\n2. Wire rope, brake liner, hook wear, wheel alignment & earthing checks.\n3. Detailed Health Checkup Report with repair/spares recommendations.',
    customerScope: '1. Crane availability for inspection (2–4 hours per crane) & LOTO permit.\n2. Safe height access equipment where required.',
    paymentTerm: '100% within 15 days after submission of Health Checkup Report.',
    deliveryTerm: 'Site inspection within 3–5 working days from PO.',
    items: [{ itemName: 'Crane Health Checkup & Safety Audit', description: 'Complete mechanical, electrical, structural & safety inspection with detailed diagnostic report', quantity: 1, unit: 'CRANE', unitPrice: 0 }]
  },
  SPARES: {
    code: 'SPARES',
    label: 'Genuine Spares Supply',
    subject: 'Offer for Supply of Genuine Crane & Hoist Spares',
    supplierScope: '1. Supply of OEM / genuine tested spares as per price schedule.\n2. Standard packing & dispatch documentation.',
    customerScope: '1. Unloading at site & installation (unless erection is separately ordered).\n2. Confirmation of crane serial no. / hoist model before dispatch.',
    paymentTerm: '100% Against Proforma Invoice prior to dispatch.',
    deliveryTerm: 'Ex-Works Pune, within 1–2 weeks from PO & advance.',
    items: [{ itemName: 'Supply of Genuine Crane / Hoist Spares', description: 'OEM replacement spare part', quantity: 1, unit: 'NOS', unitPrice: 0 }]
  }
};

export function formatMalgudiQuoteNo({
  seqNo = 610,
  revNo = 0,
  customerName = '',
  productType = 'Single Girder EOT (SGEOT)',
  capacity = '',
  dateStr = '',
  serviceFormat = ''
}) {
  const cleanCust = (customerName || 'CUSTOMER')
    .toUpperCase()
    .replace(/\b(PVT\.?|LTD\.?|PRIVATE|LIMITED|INDIA|SYSTEMS?)\b/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ') || 'CUSTOMER';

  const isSvc = productType === 'Service';
  const svcCode = isSvc && serviceFormat && SERVICE_QUOTATION_FORMATS[serviceFormat]?.code;
  const prodCode = svcCode || PRODUCT_SHORT_CODES[productType] || 'EOT';
  const capVal = Number(capacity);
  const capLabel = isSvc ? '' : (capVal > 0 ? (capVal < 1 ? `${Math.round(capVal * 1000)}KG` : `${capVal}T`)
    : capacity === 0 || capacity === '0' ? 'NA' : '');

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
  // Check kg first (e.g. "500 kg", "3000kg", "1000 KG")
  const kgMatch = str.match(/([\d.]+)\s*kg/i);
  if (kgMatch) {
    const kg = Number(kgMatch[1]);
    if (kg > 0) return Number((kg / 1000).toFixed(3));
  }
  // Check Ton / MT / T (e.g. "3T", "3 T", "5 MT", "10 Ton", "SWL: 3")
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
  const makeLabel = hoistMake === 'Carlstahl' ? 'Carlstahl Craftsman' : 'Malgudi';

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
    : (HOIST_CATALOG[hoistMake]?.[nearestCap]?.[holBucket] || 373425);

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
      unitPrice: 25000
    }
  ];
}

export function normalizeProductCategory(rawProductType, fallbackText = '') {
  const raw = String(rawProductType || '').trim();
  if (PRODUCT_TYPES.includes(raw)) return raw;
  const text = `${raw} ${String(fallbackText || '')}`.trim();
  if (!text) return 'Other / Custom Requirement';
  const rules = [
    { tag: 'SGEOT', full: 'Single Girder EOT (SGEOT)', re: /\bSG\s*EOT\b|SGEOT|SINGLE\s*GIRDER/i },
    { tag: 'DGEOT', full: 'Double Girder EOT (DGEOT)', re: /\bDG\s*EOT\b|DGEOT|DOUBLE\s*GIRDER/i },
    { tag: 'Jib Crane', full: 'Jib Crane', re: /\bJC\b|JIB\s*CRANE/i },
    { tag: 'Gantry', full: 'Gantry / Goliath Crane', re: /GANTRY|GOLIATH/i },
    { tag: 'Underslung', full: 'Underslung Crane', re: /UNDERSLUNG/i },
    { tag: 'WRH', full: 'Electric Wire Rope Hoist', re: /\bWRH\b|WIRE\s*ROPE\s*HOIST/i },
    { tag: 'ECH', full: 'Electric Chain Hoist', re: /\bECH\b|\bCH\b|CHAIN\s*HOIST/i },
    { tag: 'LCS', full: 'LCS Crane', re: /\bKBK\b|\bLCS\b/i },
    { tag: 'Goods Lift', full: 'Goods Lift', re: /\bGL\b|GOODS\s*LIFT/i },
    { tag: 'Service', full: 'Service', re: /\b(SVC|AMC|INST|HC|SPARES)\b|SERVICE/i },
  ];
  const matched = rules.filter((r) => r.re.test(text));
  if (matched.length > 1) return matched.map((m) => m.tag).join(' / ');
  if (matched.length === 1) return matched[0].full;
  return raw || 'Other / Custom Requirement';
}

export function matchesProductFilter(quote, filterValue) {
  if (!filterValue || filterValue === 'ALL') return true;
  const norm = normalizeProductCategory(quote?.productType, quote?.quoteNumber);
  if (norm === filterValue) return true;
  if (filterValue === 'Single Girder EOT (SGEOT)' && norm.includes('SGEOT')) return true;
  if (filterValue === 'Double Girder EOT (DGEOT)' && norm.includes('DGEOT')) return true;
  return false;
}
