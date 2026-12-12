


export const DEFAULT_MASTER_RATES = {
  profitMarginPct: 10,
  steelDensity: 10,
  scrapPct: 10,
  machiningCostPerCrane: 10,
  sgGirder: { material: 10, labour: 10, shot: 10, transport: 10 },
  sgPlatform: { material: 10, labour: 10, shot: 10, transport: 10 },
  sgEndCarriage: { material: 10, labour: 10, shot: 10, transport: 10 },
  dgGirder: { material: 10, labour: 10, shot: 10, transport: 10 },
  dgPlatform: { material: 10, labour: 10, shot: 10, transport: 10 },
  dgEndCarriage: { material: 10, labour: 10, shot: 10, transport: 10 },
  panelCost: 10,
  limitSwitchesPendant: 10,
  loadCellRate: 10,
  rrcRate: 10,
  cablePerM: 10,
  cableTrackPerM: 10,
  currentCollector: 10,
  antiCollisionRate: 10,
  sgIcGantryPerM: 10,
  sgIcBusbarPerM: 10,
  sgIcRailPerM: 10,
  sgIcCrane: 10,
  sgTransport: 10,
  dgIcGantryPerM: 10,
  dgIcBusbarPerM: 10,
  dgIcRailPerM: 10,
  dgIcCrane: 10,
  dgTransport: 10,
  malgudiHoistEscalationPct: 10,
  carlstahlHoistEscalationPct: 10
};

export const GIRDER_SIZING_TABLE = [
  { type: 'SG EOT', cap: 1, spanUpTo: 7, flangeW: 350, topThk: 8, botThk: 12, webH: 450, webThk: 6 },
  { type: 'DG EOT', cap: 10, spanUpTo: 30, flangeW: 350, topThk: 8, botThk: 12, webH: 450, webThk: 6 }
];

export const CARLSTAHL_HOIST_DATA = [
  { capKg: 500, hol: 6, wb: 560, hd: 100, wt: 270, price: 100, model:'DEMO-H1' }
];

export const MALGUDI_HOIST_DATA = [
  { capKg: 1000, hol: 6, model:'DEMO-H1', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 100, wt: 270 }
];

export const DG_TROLLEY_UPLIFT = {
  10000: 10,
  15000: 10
};

export const WHEEL_BLOCK_TABLE = [
  { size: 'Ø125 mm', modelCode: 'CRWB 125', carlstahlPrice: 100, malgudiPrice: 100 },
  { size: 'Ø160 mm', modelCode: 'CRWB 160', carlstahlPrice: 100, malgudiPrice: 100 },
  { size: 'Ø200 mm', modelCode: 'CRWB 200', carlstahlPrice: 100, malgudiPrice: 100 },
  { size: 'Ø250 mm', modelCode: 'CRWB 250', carlstahlPrice: 100, malgudiPrice: 100 },
  { size: 'Ø320 mm', modelCode: 'CRWB 320', carlstahlPrice: 100, malgudiPrice: 100 },
  { size: 'Ø400 mm', modelCode: 'CRWB 400', carlstahlPrice: 100, malgudiPrice: 100 }
];

export const GANTRY_ISMB_MASTER = {
  'ISMB 150': { wtKgM: 15, listedWt: 22, costPerM: 100 },
  'ISMB 200': { wtKgM: 24.2, listedWt: 31, costPerM: 100 },
  'ISMB 250': { wtKgM: 37.3, listedWt: 44, costPerM: 100 },
  'ISMB 300': { wtKgM: 46, listedWt: 47, costPerM: 100 },
  'ISMB 350': { wtKgM: 52.4, listedWt: 59, costPerM: 100 },
  'ISMB 400': { wtKgM: 61.5, listedWt: 70, costPerM: 100 },
  'ISMB 450': { wtKgM: 72.4, listedWt: 81, costPerM: 100 },
  'ISMB 500': { wtKgM: 86.4, listedWt: 96, costPerM: 100 },
  'ISMB 550': { wtKgM: 103.7, listedWt: 115, costPerM: 100 },
  'ISMB 600': { wtKgM: 122.6, listedWt: 134, costPerM: 100 }
};

export const BUSBAR_MASTER = {
  'Silver Line': 10,
  'Safe Lane': 10,
  'Crane Kit NBM': 10
};

export const RAIL_MASTER = {
  '40 x 32': 10,
  '40 x 30': 10,
  '40 x 40': 10,
  '50 x 40': 10
};

export const CRANE_MOTOR_RATINGS_MASTER = [
  { type: 'SG EOT', cap: 2, hoistKw: '1.5', hoistSpeed: '0.33 / 4', ctKw: '0.25 or 0.37', ctSpeed: '5 × 15', ltKw: '0.37 × 2', ltSpeed: '5 × 15' }
];

export const UNISON_HOIST_SPECS_MASTER = [
  { type: 'SG EOT', cap: 1, rope: '6 mm, 6X19 Construction, Steel Core.', falls: '4 Falls.', hoistSpeed: '3.6 Mtr. / Min.', ctSpeed: '15 Mtr. / Min.', hoistMotor: '1.1 Kw. - 1 No.', ctMotor: '0.18 Kw. - 1 No.', ctWheel: 'Dia.80 mm, Single Flange.' }
];

function autoWheelBlockSize(capacityMt) {
  const c = Number(capacityMt) || 3;
  if (c <= 3) return 'Ø125 mm';
  if (c <= 5) return 'Ø160 mm';
  if (c <= 7.5) return 'Ø200 mm';
  return 'Ø250 mm';
}

export function getEotGirderSection(craneType, capacity, span) {
  const rows = GIRDER_SIZING_TABLE.filter((row) => row.type === craneType)
    .sort((first, second) => first.cap - second.cap || first.spanUpTo - second.spanUpTo);
  const selectedCapacity = (rows.find((row) => row.cap >= capacity) ?? rows.at(-1)).cap;
  const spanBands = rows.filter((row) => row.cap === selectedCapacity);
  return spanBands.find((row) => row.spanUpTo >= span) ?? spanBands.at(-1);
}

export function getEotPlateDimensions(craneType, capacity, span, overrides = {}) {
  const reference = getEotGirderSection(craneType, capacity, span);
  const withinReference = reference.cap >= capacity && reference.spanUpTo >= span;
  const base = withinReference ? {
    topWidth: reference.flangeW, topThickness: reference.topThk,
    bottomWidth: reference.flangeW, bottomThickness: reference.botThk,
    webHeight: reference.webH, webThickness: reference.webThk
  } : {};
  const fields = ['topWidth', 'topThickness', 'bottomWidth', 'bottomThickness', 'webHeight', 'webThickness'];
  const dimensions = Object.fromEntries(fields.map((key) => {
    const value = Number(overrides[key]);
    return [key, Number.isFinite(value) && value > 0 ? value : base[key]];
  }));
  return { reference: withinReference ? reference : null, base, dimensions };
}

export function getEotMainPlateWeight(dimensions, span, girderCount) {
  const { topWidth, topThickness, bottomWidth, bottomThickness, webHeight, webThickness } = dimensions;
  const area = topWidth * topThickness + bottomWidth * bottomThickness + 2 * webHeight * webThickness;
  return area * span * DEFAULT_MASTER_RATES.steelDensity * girderCount * 0.001;
}

export function computeEotCostingMaster(inputs, rates = DEFAULT_MASTER_RATES) {
  const isDG = inputs.craneType === 'DG EOT';
  const typeLabel = isDG ? 'DG EOT' : 'SG EOT';
  const cap = Number(inputs.capacity) || 3;
  const capKg = Math.round(cap * 1000);
  const span = Number(inputs.span) || 10;
  const reqHol = Number(inputs.hol) || 6;
  const runwayLen = Number(inputs.runwayLength) || 40;
  const qty = Number(inputs.noOfCranes) || 1;
  const colSpacing = Number(inputs.columnSpacing) || 6;


  const hoistTable = inputs.hoistMake === 'Carlstahl' ? CARLSTAHL_HOIST_DATA : MALGUDI_HOIST_DATA;
  const capMatches = hoistTable.filter((h) => h.capKg >= capKg).sort((a, b) => a.capKg - b.capKg);
  const targetCapKg = capMatches.length ? capMatches[0].capKg : hoistTable[hoistTable.length - 1].capKg;
  const holCandidates = hoistTable.filter((h) => h.capKg === targetCapKg).sort((a, b) => a.hol - b.hol);
  const pickedHoist = holCandidates.find((h) => h.hol >= reqHol) || holCandidates[holCandidates.length - 1];

  const escalationPct =
    inputs.hoistMake === 'Carlstahl'
      ? (Number(rates.carlstahlHoistEscalationPct) || 0)
      : (Number(rates.malgudiHoistEscalationPct) || 0);
  const dgUplift = isDG ? (DG_TROLLEY_UPLIFT[targetCapKg] || 0) : 0;
  const autoHoistPrice = Math.round(pickedHoist.price * (1 + escalationPct / 100) * (1 + dgUplift));
  const hoistPriceUsed =
    inputs.hoistPriceOverride !== '' && inputs.hoistPriceOverride !== undefined && Number(inputs.hoistPriceOverride) > 0
      ? Number(inputs.hoistPriceOverride)
      : autoHoistPrice;


  const baseGirder = getEotGirderSection(typeLabel, cap, span);

  const flangeW = Number(inputs.overrideFlangeW) || baseGirder.flangeW;
  const topThk = Number(inputs.overrideTopThk) || baseGirder.topThk;
  const botThk = Number(inputs.overrideBotThk) || baseGirder.botThk;
  const webH = Number(inputs.overrideWebH) || baseGirder.webH;
  const webThk = Number(inputs.overrideWebThk) || baseGirder.webThk;


  const density = Number(rates.steelDensity) || 7.86;
  const scrapFactor = 1 + (Number(rates.scrapPct) || 5) / 100;
  const spanMm = span * 1000;
  const numGirders = isDG ? 2 : 1;
  const endCarriageSets = isDG ? 2 : 1;
  const isaFactor = isDG ? 2 : 5;
  const stiffenerThk = isDG ? 6 : webThk;

  const topWt = flangeW * spanMm * topThk * density * 1e-6;
  const botWt = flangeW * spanMm * botThk * density * 1e-6;
  const webWt = webH * spanMm * webThk * density * 1e-6 * 2;
  const stiffenerWt = (flangeW - 110) * webH * stiffenerThk * (spanMm / 800) * density * 1e-6 * 2;
  const angleWt = isaFactor * span * 2;
  const railOnGirderWt = isDG ? 16 * span : 0;
  const oneGirderWt = topWt + botWt + webWt + stiffenerWt + angleWt + railOnGirderWt;
  const totalGirderWt = oneGirderWt * scrapFactor * numGirders;

  const girderRates = isDG ? rates.dgGirder : rates.sgGirder;
  const girderRatePerKg = girderRates.material + girderRates.labour + girderRates.shot + girderRates.transport;
  const girderCost = totalGirderWt * girderRatePerKg;


  const platformQty = inputs.platformQty !== undefined ? Number(inputs.platformQty) : 1;
  const platformBaseWt = isDG ? 75 * span : 350;
  const platformWt = platformBaseWt * scrapFactor * platformQty;
  const platformRates = isDG ? rates.dgPlatform : rates.sgPlatform;
  const platformRatePerKg = platformRates.material + platformRates.labour + platformRates.shot + platformRates.transport;
  const platformCost = platformWt * platformRatePerKg;


  const oneSetEcWt = 395.6;
  const totalEcWt = oneSetEcWt * scrapFactor * endCarriageSets;
  const ecRates = isDG ? rates.dgEndCarriage : rates.sgEndCarriage;
  const ecFabRate = ecRates.material + ecRates.labour + ecRates.shot + (isDG ? ecRates.transport : 100);
  const ecTransportFlat = isDG ? 0 : (415.3 * (ecRates.transport - 1) - 1661.3 + 1661.35 * 0);
  const ecCost = isDG
    ? totalEcWt * (ecRates.material + ecRates.labour + ecRates.shot + ecRates.transport)
    : totalEcWt * (ecRates.material + ecRates.labour + ecRates.shot + 1) + 4;
  const machiningCost = Number(rates.machiningCostPerCrane) || 2000;


  const wbSize = inputs.wheelBlockSize && inputs.wheelBlockSize !== 'Auto' ? inputs.wheelBlockSize : autoWheelBlockSize(cap);
  const wbRow = WHEEL_BLOCK_TABLE.find((w) => w.size === wbSize) || WHEEL_BLOCK_TABLE[0];
  const wbPrice = inputs.wheelBlockMake === 'Carlstahl' ? wbRow.carlstahlPrice : wbRow.malgudiPrice;


  const loadCellQty = Number(inputs.loadCellQty) || 0;
  const rrcQty = Number(inputs.rrcQty) || 0;
  const antiCollisionQty = Number(inputs.antiCollisionQty) || 0;

  const panelCost = Number(rates.panelCost) || 500;
  const limitPendant = Number(rates.limitSwitchesPendant) || 500;
  const loadCellCost = loadCellQty * (Number(rates.loadCellRate) || 500);
  const rrcCost = rrcQty * (Number(rates.rrcRate) || 500);
  const cableCost = span * (Number(rates.cablePerM) || 500);
  const cableTrackCost = span * (Number(rates.cableTrackPerM) || 1500);
  const collectorCost = Number(rates.currentCollector) || 500;
  const antiCollisionCost = antiCollisionQty * (Number(rates.antiCollisionRate) || 500);
  const electricalExclHoist = panelCost + limitPendant + loadCellCost + rrcCost + cableCost + cableTrackCost + collectorCost + antiCollisionCost;


  const companyCost = girderCost + platformCost + ecCost + machiningCost + wbPrice + hoistPriceUsed + electricalExclHoist;
  const companyCostExclHoist = companyCost - hoistPriceUsed;
  const marginMult = 1 + (Number(rates.profitMarginPct ?? inputs.profitMarginPct) || 35) / 100;
  const craneSellingPrice = Math.round(companyCost * marginMult);
  const craneSellingPriceExclHoist = Math.round(companyCostExclHoist * marginMult);


  const structureWeightKg = totalGirderWt + platformWt + totalEcWt + 152.6;
  const totalCraneWeightTon = Number(((structureWeightKg + pickedHoist.wt) / 1000).toFixed(3));
  const wheelLoadTon = Number(((structureWeightKg / 2 + capKg + pickedHoist.wt) / 2000).toFixed(3));
  const noOfColumns = Math.floor(runwayLen / colSpacing) + 1;


  const gantryRate = (GANTRY_ISMB_MASTER[inputs.gantryIsmb] || GANTRY_ISMB_MASTER['ISMB 300']).costPerM;
  const busbarRate = BUSBAR_MASTER[inputs.busbarMake] || 1800;
  const railRate = RAIL_MASTER[inputs.railSize] || 1500;
  const icGantryRate = isDG ? rates.dgIcGantryPerM : rates.sgIcGantryPerM;
  const icBusbarRate = isDG ? rates.dgIcBusbarPerM : rates.sgIcBusbarPerM;
  const icRailRate = isDG ? rates.dgIcRailPerM : rates.sgIcRailPerM;
  const icCraneRate = isDG ? rates.dgIcCrane : rates.sgIcCrane;
  const transportRate = isDG ? rates.dgTransport : rates.sgTransport;

  const optionAItems = [
    {
      itemName: `Design, manufacture and supply of ${typeLabel} crane – ${cap} T, span ${span} m, ${inputs.hoistMake} hoist, HOL ${pickedHoist.hol} m`,
      description: `SWL: ${cap} MT | Span: ${span}m | HOL: ${pickedHoist.hol}m (Req: ${reqHol}m) | ${inputs.hoistMake} (${pickedHoist.model})`,
      quantity: qty,
      unit: 'NOS',
      unitPrice: craneSellingPrice
    }
  ];
  if (inputs.supplyGantry) {
    optionAItems.push({
      itemName: `Design, manufacture and supply of gantry girder (${inputs.gantryIsmb})`,
      description: `Runway length ${runwayLen}m x 2 sides`,
      quantity: runwayLen * 2,
      unit: 'MTR',
      unitPrice: gantryRate
    });
  }
  if (inputs.supplyBusbar) {
    optionAItems.push({
      itemName: `Supply of bus bar 125A (${inputs.busbarMake})`,
      description: `Shrouded DSL busbar for ${runwayLen}m runway`,
      quantity: runwayLen,
      unit: 'MTR',
      unitPrice: busbarRate
    });
  }
  if (inputs.supplyRail) {
    optionAItems.push({
      itemName: `Supply of rail ${inputs.railSize}`,
      description: `Square bar rail for ${runwayLen}m x 2 sides`,
      quantity: runwayLen * 2,
      unit: 'MTR',
      unitPrice: railRate
    });
  }
  if (inputs.includeIc) {
    if (inputs.supplyGantry) {
      optionAItems.push({ itemName: 'Installation and commissioning of gantry', description: '', quantity: runwayLen * 2, unit: 'MTR', unitPrice: icGantryRate });
    }
    if (inputs.supplyBusbar) {
      optionAItems.push({ itemName: 'Installation and commissioning of bus bar', description: '', quantity: runwayLen, unit: 'MTR', unitPrice: icBusbarRate });
    }
    if (inputs.supplyRail) {
      optionAItems.push({ itemName: 'Installation and commissioning of rail', description: '', quantity: runwayLen * 2, unit: 'MTR', unitPrice: icRailRate });
    }
    optionAItems.push({ itemName: 'Installation and commissioning of crane', description: '', quantity: qty, unit: 'NOS', unitPrice: icCraneRate });
    optionAItems.push({ itemName: 'Transportation', description: 'Ex-Works Pune to site', quantity: 1, unit: 'LOT', unitPrice: transportRate });
  }

  const optionBItems = [
    {
      itemName: `Design, manufacture and supply of ${typeLabel} crane – ${cap} T, span ${span} m (hoist by customer)`,
      description: `Crane structure, end carriages, ${inputs.wheelBlockMake} ${wbSize} wheel blocks & VFD panel`,
      quantity: qty,
      unit: 'NOS',
      unitPrice: craneSellingPriceExclHoist
    },
    {
      itemName: 'Installation and commissioning of crane and existing hoist',
      description: '',
      quantity: qty,
      unit: 'NOS',
      unitPrice: icCraneRate
    }
  ];

  const optionATotal = optionAItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const optionBTotal = optionBItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);


  const motorRef =
    CRANE_MOTOR_RATINGS_MASTER.find((m) => m.type === typeLabel && m.cap >= cap) ||
    CRANE_MOTOR_RATINGS_MASTER[1];
  const unisonRef =
    UNISON_HOIST_SPECS_MASTER.find((u) => u.type === typeLabel && u.cap >= cap) ||
    UNISON_HOIST_SPECS_MASTER[2];

  const technicalSummary = [
    { key: 'Type of crane', value: `${isDG ? 'Double' : 'Single'} Girder EOT crane` },
    { key: 'Capacity', value: `${cap} T` },
    { key: 'Span', value: `${span} m` },
    { key: 'Height of lift', value: `${pickedHoist.hol} m (standard; required ${reqHol} m)` },
    { key: 'Runway length / rails', value: `${runwayLen} m runway; ${inputs.supplyRail ? `${runwayLen * 2} m rail (${inputs.railSize})` : 'rail not included'}` },
    { key: 'No. of cranes', value: String(qty) },
    { key: 'Hoist make / model', value: `${inputs.hoistMake} – ${pickedHoist.model}` },
    { key: 'Wheel block', value: `${inputs.wheelBlockMake} make, ${wbSize}` },
    { key: 'Gantry girder / bus bar', value: [`${inputs.gantryIsmb}`, inputs.supplyBusbar ? inputs.busbarMake + ' bus bar' : 'bus bar not included'].join(' / ') },
    { key: 'Class of duty', value: 'M5 (Class II) As per IS 3177, IS3938 & IS 807' },
    { key: 'Wire rope', value: unisonRef.rope },
    { key: 'No. of falls', value: unisonRef.falls },
    { key: 'Hoist motor (kW)', value: motorRef.hoistKw },
    { key: 'Hoisting speed', value: motorRef.hoistSpeed },
    { key: 'Cross travel motor (kW)', value: motorRef.ctKw },
    { key: 'Cross travel speed', value: motorRef.ctSpeed },
    { key: 'Long travel motor (kW)', value: motorRef.ltKw },
    { key: 'Long travel speed', value: motorRef.ltSpeed },
    { key: 'Type of control', value: 'Variable Frequency Drive (VFD)' },
    { key: 'Brake', value: 'DC Electromagnetic Disc Brake.' },
    { key: 'Limit switches', value: 'Rotary & Gravity for Hoisting. Lever type for Cross Travel.' },
    { key: 'Hook', value: 'Single Shank Swiveling Type.' },
    { key: 'Power supply', value: '415 V, 3 Phase AC, 50 Hz.' },
    { key: 'Control voltage', value: '110V.' }
  ];

  return {
    hoist: {
      appliedHol: pickedHoist.hol,
      model: pickedHoist.model,
      listPrice: pickedHoist.price,
      escalationPct,
      dgUplift,
      hoistPriceUsed,
      hoistWeightKg: pickedHoist.wt,
      wheelBaseMm: pickedHoist.wb || 'n/a',
      hookDispMm: pickedHoist.hd || 'n/a'
    },
    girder: {
      spanBand: baseGirder.spanUpTo,
      flangeW,
      topThk,
      botThk,
      webH,
      webThk,
      topWt,
      botWt,
      webWt,
      stiffenerWt,
      angleWt,
      railOnGirderWt,
      oneGirderWt,
      totalGirderWt,
      ratePerKg: girderRatePerKg,
      cost: girderCost
    },
    platform: { weightKg: platformWt, ratePerKg: platformRatePerKg, cost: platformCost },
    endCarriage: { oneSetWt: oneSetEcWt, totalWt: totalEcWt, cost: ecCost, machiningCost },
    wheelBlock: { size: wbSize, modelCode: wbRow.modelCode, price: wbPrice },
    electrical: {
      hoist: hoistPriceUsed,
      panel: panelCost,
      limitPendant,
      loadCell: loadCellCost,
      rrc: rrcCost,
      cable: cableCost,
      cableTrack: cableTrackCost,
      collector: collectorCost,
      antiCollision: antiCollisionCost,
      subtotalExclHoist: electricalExclHoist,
      subtotalInclHoist: hoistPriceUsed + electricalExclHoist
    },
    summary: {
      companyCost,
      companyCostExclHoist,
      profitMarginPct: Number(rates.profitMarginPct ?? inputs.profitMarginPct) || 35,
      craneSellingPrice,
      craneSellingPriceExclHoist,
      structureWeightKg,
      totalCraneWeightTon,
      wheelLoadTon,
      noOfColumns
    },
    optionA: { items: optionAItems, total: optionATotal },
    optionB: { items: optionBItems, total: optionBTotal },
    technicalSummary
  };
}



export const DEFAULT_KBK_RATES = {
  kbkProfilePerM: 10,
  kbkBridgePerM: 10,
  kbkTrolleyFestoonBase: 10,
  supportStructurePerM: 10,
  icWithStructure: 10,
  icWithoutStructure: 10,
  transportWithStructure: 10,
  transportWithoutStructure: 10,
  profitMarginPct: 10
};

export function computeKbkStructureWorking(bay, rates = DEFAULT_KBK_RATES) {
  const cap = bay.capacityTon !== '' && bay.capacityTon !== undefined ? Number(bay.capacityTon) : 1;
  const capKg = Math.round(cap * 1000);
  const span = Number(bay.span) || 6;
  const bayLen = Number(bay.bayLength) || 18;
  const colSpacing = Number(bay.columnSpacing) || 5;
  const colHeight = Number(bay.columnHeight) || 6;
  const structMarkupMode = bay.structureMarkupMode === 'fixed' ? 'fixed' : 'pct';
  const structMarginVal = bay.structureMarginPct !== undefined && bay.structureMarginPct !== ''
    ? Number(bay.structureMarginPct)
    : (bay.profitMarginPct !== undefined ? Number(bay.profitMarginPct) : (Number(rates.profitMarginPct) || 35));
  const structDiscountPct = Math.min(100, Math.max(0, Number(bay.structureDiscountPct) || 0));



  const rawColumns = (bayLen / colSpacing + 1) * 2;
  const noOfColumns = Math.max(4, Math.floor(rawColumns));
  const totalCt = span + 1;
  const noOfCtBeam = (noOfColumns / 2) * totalCt;
  const noOfLtBeam = bayLen * 2;

  const isHeavy = capKg >= 750;
  const tubeKgPerM = isHeavy ? 35 : 24;
  const basePlateKgEach = isHeavy ? 44.016 : 18.4;
  const topPlateKgEach = isHeavy ? 12.4 : 9.2;
  const crossBeamKgPerM = capKg <= 250 ? 15 : 25;
  const runwayBeamKgPerM = isHeavy ? 25 : 15;

  const tubeRate = Number(rates.tubeRatePerKg) || 75;
  const beamRate = Number(rates.beamRatePerKg) || 65;
  const plateRate = Number(rates.plateRatePerKg) || 70;
  const labourRate = Number(rates.structureLabourPerKg) || 25;
  const wastagePct = 0.05;
  const profitMult = structMarkupMode === 'fixed' ? 0 : structMarginVal / 100;

  const buildFabRow = (sl, details, qtyMtr, wtKg, matRatePerKg) => {
    const matCost = wtKg * matRatePerKg;
    const wastage = matCost * wastagePct;
    const labCost = wtKg * labourRate;
    const amount = matCost + wastage + labCost;
    const profit = amount * profitMult;
    const total = amount + profit;
    return { sl, details, qtyMtr, wtKg, matCost, wastage, labCost, amount, profit, total };
  };

  const colQtyMtr = noOfColumns * colHeight;
  const topPlatesQty = noOfColumns * 2;
  const cleatsQty = noOfColumns * 2;

  const rows = [
    buildFabRow(1, 'VERTICAL SUPPORT COL. TUBE 150X150', colQtyMtr, colQtyMtr * tubeKgPerM, tubeRate),
    buildFabRow(2, 'BASE PLATES', noOfColumns, noOfColumns * basePlateKgEach, plateRate),
    buildFabRow(3, 'TOP PLATES', topPlatesQty, topPlatesQty * topPlateKgEach, plateRate),
    buildFabRow(4, 'HORIZONTAL TOP CROSS BEAM ISMB 200', noOfCtBeam, noOfCtBeam * crossBeamKgPerM, beamRate),
    buildFabRow(5, 'HORIZONTAL TOP RUNWAY BEAM ISMB 200', noOfLtBeam, noOfLtBeam * runwayBeamKgPerM, beamRate),
    {
      sl: 6,
      details: 'Beam Clamp',
      qtyMtr: noOfColumns,
      wtKg: 0,
      matCost: 100,
      wastage: 0,
      labCost: 100,
      amount: noOfColumns * 2500,
      profit: 0,
      total: noOfColumns * 2500
    },
    buildFabRow(7, 'BEAM TO BEAM JOINING CLEATS', cleatsQty, cleatsQty * 1.965, plateRate),
    {
      sl: 8,
      details: 'HARDWARES',
      qtyMtr: 50,
      wtKg: 0,
      matCost: 100,
      wastage: 0,
      labCost: 100,
      amount: 100,
      profit: 0,
      total: 7500
    },
    {
      sl: 9,
      details: 'Chemical Anchor',
      qtyMtr: colQtyMtr,
      wtKg: 0,
      matCost: 100,
      wastage: 0,
      labCost: 100,
      amount: colQtyMtr * 1000,
      profit: 0,
      total: colQtyMtr * 1000
    }
  ];

  const totalWeightKg = rows.reduce((s, r) => s + (r.wtKg || 0), 0);
  const paintingCost = totalWeightKg * (capKg <= 250 ? 8 : 10);
  rows.push({
    sl: 10,
    details: 'PAINTING',
    qtyMtr: 0,
    wtKg: 0,
    matCost: 100,
    wastage: 0,
    labCost: 100,
    amount: paintingCost,
    profit: 0,
    total: paintingCost
  });

  const rawStructureList = rows.reduce((s, r) => s + (r.total || 0), 0) + (structMarkupMode === 'fixed' ? structMarginVal : 0);
  const structureDiscount = rawStructureList * (structDiscountPct / 100);
  const structureTotal = Math.round(rawStructureList - structureDiscount);
  return {
    rawColumns: Number(rawColumns.toFixed(2)),
    noOfColumns,
    noOfCtBeam,
    noOfLtBeam,
    totalWeightKg,
    rows,
    structureTotal
  };
}

export function computeKbkCostingSheet(bays = [], rates = DEFAULT_KBK_RATES) {
  const computedBays = bays.map((bay) => {
    const cap = bay.capacityTon !== '' && bay.capacityTon !== undefined ? Number(bay.capacityTon) : 0;
    const capKg = Math.round(cap * 1000);
    const span = Number(bay.span) || 6;
    const hol = Number(bay.liftHeight) || 3;
    const bayLen = Number(bay.bayLength) || 18;
    const qty = Number(bay.qty) || 1;
    const hoistMake = bay.hoistMake || 'DemoWorks';
    const marginPct = bay.profitMarginPct !== undefined ? Number(bay.profitMarginPct) : (Number(rates.profitMarginPct) || 35);


    let hoistCost = 0;
    if (cap > 0) {
      if (hoistMake === 'Carlstahl') {
        hoistCost = Math.round(500 + cap * 500 + hol * 500);
      } else {
        hoistCost = Math.round(500 + cap * 500 + hol * 500);
      }
    }

    const railAndBridgeRaw =
      bayLen * 2 * (Number(rates.kbkProfilePerM) || 500) +
      span * (Number(rates.kbkBridgePerM) || 500) +
      (Number(rates.kbkTrolleyFestoonBase) || 500) +
      (bay.travel === 'motorised' ? (Number(rates.frictionDrivePrice) || 500) : 0);
    const kbkBase = railAndBridgeRaw + hoistCost;
    const kbkMarkup = bay.kbkMarkupMode === 'fixed' ? marginPct : kbkBase * (marginPct / 100);
    const kbkList = kbkBase + kbkMarkup;
    const kbkDiscountPct = Math.min(100, Math.max(0, Number(bay.kbkDiscountPct) || 0));
    const kbkNet = kbkList * (1 - kbkDiscountPct / 100);
    const kbkSystemUnitPrice =
      bay.kbkPriceOverride !== '' && bay.kbkPriceOverride !== undefined && Number(bay.kbkPriceOverride) > 0
        ? Number(bay.kbkPriceOverride)
        : Math.round(kbkNet);

    const capText = cap > 0 ? ` of ${cap < 1 ? `${capKg} Kg (${cap}T)` : `${cap}T`} Capacity` : '';
    const rows = [
      {
        description: `Design manufacturing and Supply of KBK Rail System${capText}`,
        qty,
        uom: 'NOS',
        span: `${span}m`,
        liftHeight: `${hol}m`,
        bayLength: `${bayLen}`,
        unitPrice: kbkSystemUnitPrice
      }
    ];

    const structureWorking = computeKbkStructureWorking(bay, rates);
    if (bay.withStructure) {
      const structPrice =
        Number(bay.supportRateOverride) > 0
          ? Number(bay.supportRateOverride)
          : structureWorking.structureTotal;
      rows.push({
        description: 'Supply of Support Structure',
        qty: 1,
        uom: 'SET',
        span: '',
        liftHeight: '',
        bayLength: '',
        unitPrice: structPrice
      });
    }

    if (bay.includeIc !== false) {
      const icPrice =
        Number(bay.icOverride) > 0
          ? Number(bay.icOverride)
          : bay.withStructure
          ? Number(rates.icWithStructure) || 500
          : Number(rates.icWithoutStructure) || 500;
      rows.push({
        description: bay.withStructure
          ? 'Installation and Commissioning of Crane and support structure'
          : 'Installation and Commissioning of KBK Rail System',
        qty,
        uom: 'SET',
        span: '',
        liftHeight: '',
        bayLength: '',
        unitPrice: icPrice
      });
    }

    if (bay.includeTransport !== false) {
      const transPrice =
        Number(bay.transportOverride) > 0
          ? Number(bay.transportOverride)
          : bay.withStructure
          ? Number(rates.transportWithStructure) || 500
          : Number(rates.transportWithoutStructure) || 500;
      rows.push({
        description: bay.withStructure
          ? 'Transportation (KBK System + Support Structure)'
          : 'Transportation (KBK System Only — Without Structure)',
        qty: 1,
        uom: 'LOT',
        span: '',
        liftHeight: '',
        bayLength: '',
        unitPrice: transPrice
      });
    }

    const totalCostPerBay = rows.reduce((s, r) => s + (r.qty || 0) * (r.unitPrice || 0), 0);
    return {
      areaName: bay.areaName || 'KBK Bay',
      rows,
      structureWorking,
      totalCostPerBay
    };
  });

  const grandProjectTotal = computedBays.reduce((s, b) => s + b.totalCostPerBay, 0);
  const firstBay = bays[0] || {};
  const firstCap = Number(firstBay.capacityTon) || 0;
  const techSpecs = [
    { key: 'Type of Crane', value: 'KBK / LCS Modular Light Crane System' },
    { key: 'Crane Capacity (SWL)', value: firstCap > 0 ? `${firstCap} Ton (${Math.round(firstCap * 1000)} Kg)` : 'As per Bay Schedule' },
    { key: 'Hoist Make', value: firstBay.hoistMake || 'DemoWorks' },
    { key: 'Span / Width', value: bays.map((b) => `${b.span} m`).join(' / ') },
    { key: 'Height of Lift (HOL)', value: `${firstBay.liftHeight || 3} Meters` },
    { key: 'Bay Length', value: bays.map((b) => `${b.bayLength} m`).join(' / ') },
    { key: 'Number of CT', value: `${firstBay.bridges || 1} No.` },
    { key: 'Number of Hoists', value: `${firstBay.qty || 1} No.` },
    { key: 'Operation', value: 'From Floor Through Pendant Push Button Control' },
    { key: 'Location', value: 'Indoor' },
    { key: 'Long Travel', value: 'Manual Push-Pull / Friction Drive' },
    { key: 'Cross Travel', value: 'Manual Push-Pull / Motorized' },
    { key: 'Support Structure', value: bays.some((b) => b.withStructure) ? 'Our Scope (Free-Standing Columns & Beams)' : 'Customer Scope (Existing Structure)' },
    { key: 'Painting', value: 'RAL 1028 Epoxy Paint' },
    { key: 'MPCB Box', value: '1 No.' },
    { key: 'Power Supply', value: '415 V, 3 Phase, 50 Hz AC' },
    { key: 'Control Voltage', value: '24 V / 110 V AC' },
    { key: 'Qty', value: String(bays.reduce((s, b) => s + (Number(b.qty) || 1), 0)) }
  ];

  return { bays: computedBays, grandProjectTotal, techSpecs };
}
