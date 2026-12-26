import { buildClhd10Specs } from './clhdCrab.js';
import { parseHoistCapacityTonnes } from './quotationRfq.js';
import { buildHoistSpecs, HOIST_CATALOG, MALGUDI_SG_HOIST_SPECS } from './craneTemplates.js';
import rows from './craftsmanChainSpecs.json';
import { craftsmanVariants } from './craftsmanVariants.js';

export const craftsmanChain = craftsmanVariants(rows);

// Carl Stahl Craftsman E-Series price list (Base = 3m lift, plus extra per-meter chain/cable).
const carlstahlESeries = [
  { kg: 250, model: 'ES 2X', perMtr: 3090, singleHole: true, doubleHole: true, hook: 95151, eye: 92505, eye4: 106942.5, eye6: 116203.5, manual: 101104, power4: 144984, power6: 152260 },
  { kg: 500, model: 'ES 3', perMtr: 3090, singleHole: true, doubleHole: true, hook: 100443, eye: 97797, eye4: 112234.5, eye6: 121495.5, manual: 106396.5, power4: 150276, power6: 157552.5 },
  { kg: 1000, model: 'ES 4', perMtr: 3090, singleHole: false, doubleHole: true, hook: 161679, eye: 161679, eye4: 176389.5, eye6: 185829, manual: 177177, power4: 220888.5, power6: 228301.5 },
  { kg: 1000, model: 'ES 4e', perMtr: 3090, singleHole: false, doubleHole: true, hook: 161679, eye: 161679, eye4: 176389.5, eye6: 185829, manual: 177177, power4: 220888.5, power6: 228301.5 },
  { kg: 1600, model: 'ES 5', perMtr: 3090, singleHole: false, doubleHole: true, hook: 188643, eye: 188643, eye4: 203353.5, eye6: 212793, manual: 206955, power4: 247852.5, power6: 255265.5 },
  { kg: 2000, model: 'ES 4', perMtr: 6090, singleHole: false, doubleHole: true, hook: 180547, eye: 180547, eye4: 195268, eye6: 204707.5, manual: 196055.5, power4: 239756.5, power6: 247169.5 },
  { kg: 2500, model: 'ES 5-I', perMtr: 6720, singleHole: false, doubleHole: true, hook: 262122, eye: 262122, manual: 262122, power4: 321321, power6: 328744.5 },
  { kg: 3200, model: 'ES 5', perMtr: 6720, singleHole: false, doubleHole: true, hook: 210094, eye: 210094, manual: 210094, power4: 269303.5, power6: 276727 },
  { kg: 5000, model: 'ES 6x', perMtr: 15833, singleHole: false, doubleHole: true, hook: 321982, eye: 321982, manual: 321982, power4: 397004.5, power6: 404428 }
];

// Hook-mounted 4 m TCH price list and separate trolley add-ons.
const tchModels = [
  [250, 'TCH-02-1-4-48', '8 / 2', 1, 66530, 13300, 31800],
  [500, 'TCH-05-1-4-48', '8 / 2', 1, 70880, 14300, 33180],
  [1000, 'TCH-10-2-4-48', '4 / 1', 2, 86300, 16200, 37300],
  [1000, 'TCH-10-1-4-48', '8 / 2', 1, 110300, 16200, 37300],
  [2000, 'TCH-20-2-4-48', '4 / 1', 2, 129400, 22700, 40200],
  [3000, 'TCH-30-2-4-48', '4 / 1', 2, 270283, 34560, 65200],
  [5000, 'TCH-50-2-4-48', '4 / 1', 2, 328507, 45600, 85000]
];

// EURO / SE rate sheet. Base rates are for a hook-mounted hoist with 6 m lift.
const euroModels = [
  [125, 'EURO 0.301', 32400, 3500, 6100, 33000, 400],
  [300, 'SE 0.501', 38100, 3500, 6100, 33000, 500],
  [500, 'SE 0101', 44900, 3500, 6100, 33000, 500],
  [1000, 'EURO 0101', 58500, 4600, 6100, 33000, 500],
  [2000, 'EURO 0202', 68300, 6900, 7700, 103600, 1000],
  [3000, 'EURO 0301', 94500, 9500, 10700, 40800, 1000],
  [5000, 'EURO 0502', 115500, 15000, 16100, 50100, 2000]
];

// Loadmate (EURO / SE) technical specifications by capacity in kg.
const loadmateSpecs = {
  125: { falls: '1', hoistSpeed: '9 m/min', ctSpeed: '10 m/min', hoistMotor: '0.37 kW', ctMotor: '0.4 kW', chainDia: '4.0 mm' },
  250: { falls: '1', hoistSpeed: '7.8 m/min', ctSpeed: '10 m/min', hoistMotor: '0.75 kW', ctMotor: '0.4 kW', chainDia: '6.3 mm' },
  300: { falls: '1', hoistSpeed: '7.8 m/min', ctSpeed: '10 m/min', hoistMotor: '0.75 kW', ctMotor: '0.4 kW', chainDia: '6.3 mm' },
  500: { falls: '1', hoistSpeed: '6.8 m/min', ctSpeed: '10 m/min', hoistMotor: '1.1 kW', ctMotor: '0.4 kW', chainDia: '7.1 mm' },
  1000: { falls: '1', hoistSpeed: '7.2 m/min', ctSpeed: '10 m/min', hoistMotor: '1.5 kW', ctMotor: '0.4 kW', chainDia: '8 mm' },
  2000: { falls: '2', hoistSpeed: '3.6 m/min', ctSpeed: '10 m/min', hoistMotor: '1.5 kW', ctMotor: '0.4 kW', chainDia: '8 mm' },
  3000: { falls: '1', hoistSpeed: '5.4 m/min', ctSpeed: '10 m/min', hoistMotor: '3 kW', ctMotor: '0.4 kW', chainDia: '11.2 mm' },
  5000: { falls: '2', hoistSpeed: '2.7 m/min', ctSpeed: '10 m/min', hoistMotor: '3 kW', ctMotor: '0.75 kW', chainDia: '11.2 mm' },
  7500: { falls: '3', hoistSpeed: '1.9 m/min', ctSpeed: '10 m/min', hoistMotor: '3 kW', ctMotor: '1.0 kW', chainDia: '11.2 mm' },
  10000: { falls: '4', hoistSpeed: '2.7 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '1.5 kW', chainDia: '11.2 mm' },
  15000: { falls: '6', hoistSpeed: '1.9 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '1 × 2 kW', chainDia: '11.2 mm' },
  20000: { falls: '8', hoistSpeed: '1.4 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '1.5 × 2 kW', chainDia: '11.2 mm' },
  25000: { falls: '10', hoistSpeed: '1.1 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '1.5 × 2 kW', chainDia: '11.2 mm' },
  30000: { falls: '12', hoistSpeed: '0.9 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '2 × 2 kW', chainDia: '11.2 mm' },
  35000: { falls: '14', hoistSpeed: '0.8 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '2.5 × 2 kW', chainDia: '11.2 mm' },
  40000: { falls: '16', hoistSpeed: '0.7 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '3.0 × 2 kW', chainDia: '11.2 mm' },
  45000: { falls: '18', hoistSpeed: '0.63 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '3.0 × 2 kW', chainDia: '11.2 mm' },
  50000: { falls: '20', hoistSpeed: '0.55 m/min', ctSpeed: '10 m/min', hoistMotor: '3 × 2 kW', ctMotor: '4.0 × 2 kW', chainDia: '11.2 mm' }
};

const getLoadmateDetails = (kg, mounting) => {
  const s = loadmateSpecs[kg];
  if (!s) return {};
  const isElectric = mounting === electric;
  const isGeared = /geared/i.test(mounting);
  const isPush = /push-pull/i.test(mounting);
  return {
    'No. of Falls': s.falls,
    'Hoisting Speed': s.hoistSpeed,
    'Hoisting Motor': s.hoistMotor,
    'Load Chain Dia': s.chainDia,
    ...(isElectric ? { 'Cross Travel Speed': s.ctSpeed, 'Cross Travel Motor': s.ctMotor } : {}),
    ...(isGeared ? { 'Cross Travel Speed': 'Manual (Geared Trolley — 3 m hand chain)' } : {}),
    ...(isPush ? { 'Cross Travel Speed': 'Manual (Push-Pull Trolley)' } : {}),
    'Power Supply': '415 V, 50 Hz, 3 phase'
  };
};

const hook = 'Hook mounted';
const electric = 'Electric trolley';

export function getQuotationHoistOptions({ make, capacity, lift, flangeWidth }) {
  const tonnes = parseHoistCapacityTonnes(capacity);
  const capacityKg = Number(tonnes) * 1000;
  const kg = Math.round(capacityKg);
  if (Math.abs(capacityKg - kg) > 1e-7) return [];
  const meters = Number(lift);
  if (!(kg > 0) || !['Carlstahl', 'Malgudi'].includes(make)) return [];

  const makeLabel = make === 'Carlstahl' ? 'Carl Stahl Craftsman' : 'Malgudi Make';
  const chain = (series, model, standardLift, mounting, rate, details = {}, extra = {}) => {
    const specs = {
      Make: makeLabel,
      'Hoist Type': `Electric Chain Hoist - ${series}`,
      'Model No.': model,
      'Load Capacity (SWL)': `${kg} kg`,
      'Height of Clear Lift': meters > 0 ? `${meters} m` : 'N/A',
      'Standard Catalog Lift': standardLift ? `${standardLift} m` : 'To confirm',
      Mounting: mounting,
      ...details
    };
    return {
      id: `${series}|${model}|${mounting}`,
      label: [series, model, mounting].filter(Boolean).join(' / '),
      title: `Electric Chain Hoist - ${model}`,
      rate,
      baseLift: extra.baseLift ?? standardLift ?? 3,
      baseRate: extra.baseRate ?? rate,
      perMtr: extra.perMtr ?? 0,
      specs: Object.entries(specs).filter(([, value]) => value).map(([key, value]) => ({ key, value }))
    };
  };

  const ePriceList = carlstahlESeries.filter((e) => e.kg === kg);
  const ePrice = ePriceList[0];
  const carlLift = meters > 0 ? meters : 3;
  const carlCalc = (base, priceRow = ePrice) => (base != null ? Math.round(base + Math.max(0, carlLift - 3) * (priceRow?.perMtr || 0)) : null);

  const dSeriesOptions = craftsmanChain
    .filter((model) => model.kg === kg && /^CA/.test(model.model))
    .map(({ model, configuration, lift: standardLift, specs }) =>
      chain('D Series / ' + configuration, model, standardLift, '', null, specs));

  const eSeriesSpecVariants = craftsmanChain
    .filter((model) => model.kg === kg && !/^CA/.test(model.model))
    .map(({ model, configuration, lift: standardLift, specs }) => {
      const isVfd = /VFD/i.test(configuration);
      const base = ePrice ? (isVfd ? (ePrice.power4 ?? ePrice.hook) : ePrice.hook) : null;
      return chain('E Series / ' + configuration, model, standardLift, isVfd ? 'Electric / Power trolley (VFD)' : 'Hook / Trolley (Contactor)', base != null ? carlCalc(base) : null, specs, ePrice ? {
        baseLift: 3,
        baseRate: base,
        perMtr: ePrice.perMtr
      } : {});
    });

  const options = make === 'Carlstahl'
    ? (ePriceList.length
        ? [
            ...ePriceList.flatMap((ep) => [
              ['Hook mounted (2-Way Pendant)', ep.hook],
              ...(ep.singleHole ? [
                ['LCS Single Hole (2-Way Pendant)', ep.eye],
                ...(ep.eye4 != null ? [['LCS Single Hole (4-Way Pendant)', ep.eye4]] : []),
                ...(ep.eye6 != null ? [['LCS Single Hole (6-Way Pendant)', ep.eye6]] : [])
              ] : []),
              ...(ep.doubleHole ? [
                ['LCS Double Hole (2-Way Pendant)', ep.eye],
                ...(ep.eye4 != null ? [['LCS Double Hole (4-Way Pendant)', ep.eye4]] : []),
                ...(ep.eye6 != null ? [['LCS Double Hole (6-Way Pendant)', ep.eye6]] : [])
              ] : []),
              ['Manual / Geared trolley (2-Way Pendant)', ep.manual],
              ['Electric / Power trolley (4-Way Pendant)', ep.power4],
              ...(ep.power6 != null ? [['Electric / Power trolley (6-Way Pendant)', ep.power6]] : [])
            ].map(([mounting, base]) => {
              const modelToken = ep.model.replace(/\s+/g, '').toLowerCase();
              const matchedSpec =
                craftsmanChain.find((m) => m.kg === kg && m.model.toLowerCase().startsWith(modelToken)) ||
                craftsmanChain.find((m) => m.kg === kg && !/^CA/.test(m.model)) ||
                craftsmanChain.find((m) => m.kg === kg);
              return chain('E Series', ep.model, 3, mounting, carlCalc(base, ep), matchedSpec?.specs || {}, {
                baseLift: 3,
                baseRate: base,
                perMtr: ep.perMtr
              });
            })),
            ...eSeriesSpecVariants,
            ...dSeriesOptions
          ]
        : craftsmanChain.filter((model) => model.kg === kg).map(({ model, configuration, lift: standardLift, specs }) =>
            chain((/^CA/.test(model) ? 'D Series / ' : 'E Series / ') + configuration, model, standardLift, '', null, specs)))
    : [
        ...tchModels.filter(([size]) => size === kg).flatMap(([, model, speed, falls, base, manual, motorized]) => {
          const perMtr = kg <= 1000 ? 1500 : kg <= 2000 ? 2500 : 3500;
          const stdLift = 4;
          const effLift = meters > 0 ? meters : stdLift;
          return [[hook, 0], ['Manual trolley', manual], [electric, motorized]].map(([mounting, addOn]) => {
            const baseTotal = base + addOn;
            const rate = meters > 0 ? Math.round(baseTotal + Math.max(0, effLift - stdLift) * perMtr) : baseTotal;
            return chain('TEJ (TCH)', model, stdLift, mounting, rate, {
              'Lifting speed fast/slow': `${speed} m/min`,
              'No. of Falls': String(falls),
              'Control Supply': '48 V',
              'Power Supply': '415 V, 50 Hz, 3 phase',
              ...(mounting === electric ? { 'Travel Speed': '18 m/min' } : {})
            }, {
              baseLift: stdLift,
              baseRate: baseTotal,
              perMtr
            });
          });
        }),
        ...euroModels.filter(([size]) => size === kg || (kg === 250 && size === 300)).flatMap(([, model, base, push, geared, motorized, extraLift]) => {
          const stdLift = 6;
          const effLift = meters > 0 ? meters : stdLift;
          return [[hook, 0], ['Push-pull trolley', push], ['Geared trolley (3 m control chain)', geared], [electric, motorized]]
            .map(([mounting, addOn]) => {
              const baseTotal = base + addOn;
              const rate = meters > 0 ? Math.round(baseTotal + Math.max(0, effLift - stdLift) * extraLift) : baseTotal;
              return chain('Loadmate (EURO / SE)', model, stdLift, mounting, rate, getLoadmateDetails(kg, mounting), {
                baseLift: stdLift,
                baseRate: baseTotal,
                perMtr: extraLift
              });
            });
        }),
        ...(euroModels.some(([size]) => size === kg || (kg === 250 && size === 300)) || !loadmateSpecs[kg]
          ? []
          : [hook, 'Geared trolley (3 m control chain)', electric].map((mounting) =>
              chain('Loadmate (EURO / SE)', `LM-${kg / 1000}T`, 6, mounting, null, getLoadmateDetails(kg, mounting))))
      ];

  const wireRates = HOIST_CATALOG[make]?.[kg / 1000];
  if (wireRates) {
    const specs = buildHoistSpecs({ capacity: kg / 1000, hol: meters, hoistMake: make, flangeWidth })
      .map((row) => row.key === 'Make' ? { ...row, value: makeLabel }
        : row.key === 'Height of Clear Lift' && !meters ? { ...row, value: 'N/A' } : row);
    const wireBucket = meters > 0 ? (meters <= 6 ? 6 : meters <= 9 ? 9 : 12) : 6;
    const wireRate = wireRates[meters] ?? wireRates[wireBucket] ?? null;
    options.push({
      id: 'wire-rope',
      label: 'Electric Wire Rope Hoist',
      title: 'Electric Wire Rope Hoist',
      rate: wireRate,
      baseLift: wireBucket,
      baseRate: wireRate,
      perMtr: 0,
      specs
    });
  }
  if (make === 'Carlstahl' && kg === 10000) {
    options.push({
      id: 'wire-rope-clhd-10',
      label: 'CLHD 10 (Double Girder Crab)',
      title: 'Double Girder Crab Hoist - CLHD 10',
      rate: null,
      baseLift: 6,
      baseRate: null,
      perMtr: 0,
      specs: buildClhd10Specs({ hol: meters, makeLabel })
    });
  }
  if (make === 'Malgudi') {
    const capT = kg / 1000;
    const sgKeys = Object.keys(MALGUDI_SG_HOIST_SPECS).map(Number).sort((a, b) => a - b);
    const sgKey = sgKeys.find((k) => k >= capT);
    const sgSpec = sgKey != null ? MALGUDI_SG_HOIST_SPECS[sgKey] : null;
    if (sgSpec) {
      const wireBucket = meters > 0 ? (meters <= 6 ? 6 : meters <= 9 ? 9 : 12) : 6;
      const wireRate = wireRates ? (wireRates[meters] ?? wireRates[wireBucket] ?? null) : null;
      options.push({
        id: 'wire-rope-unison',
        label: `Unison / ${sgSpec.model} (Single Girder Wire Rope Hoist)`,
        title: `Unison Electric Wire Rope Hoist - ${sgSpec.model}`,
        rate: wireRate,
        baseLift: wireBucket,
        baseRate: wireRate,
        perMtr: 0,
        specs: [
          { key: 'Make', value: 'Malgudi Make (Unison)' },
          { key: 'Hoist Type', value: 'Electric Wire Rope Hoist (Single Girder)' },
          { key: 'Model No.', value: sgSpec.model },
          { key: 'Load Capacity (SWL)', value: `${capT} T` },
          { key: 'Height of Clear Lift', value: meters > 0 ? `${meters} m` : 'N/A' },
          { key: 'Hoist Motor', value: sgSpec.hoistKw },
          { key: 'Hoisting Speed', value: sgSpec.hoistSpeed },
          { key: 'Cross Travel Motor', value: sgSpec.ctKw },
          { key: 'Cross Travel Speed', value: sgSpec.ctSpeed },
          { key: 'Wire Rope', value: sgSpec.rope },
          { key: 'No. of Falls', value: sgSpec.falls },
          { key: 'CT Wheel', value: sgSpec.ctWheel },
          { key: 'Power Supply', value: '415 V, 50 Hz, 3 phase' }
        ]
      });
    }
  }
  return options;
}

const SAVED_HOIST_RATES_KEY = 'erp_saved_hoist_rates';

export function getSavedHoistRates() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const parsed = JSON.parse(localStorage.getItem(SAVED_HOIST_RATES_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCustomHoistRates(entries = {}) {
  try {
    if (typeof localStorage === 'undefined') return {};
    const current = getSavedHoistRates();
    let changed = false;
    for (const [k, v] of Object.entries(entries || {})) {
      const key = String(k || '').trim().toLowerCase();
      const val = Number(v);
      if (key && Number.isFinite(val) && val > 0) {
        current[key] = Math.round(val);
        changed = true;
      }
    }
    if (changed) localStorage.setItem(SAVED_HOIST_RATES_KEY, JSON.stringify(current));
    return current;
  } catch {
    return {};
  }
}

export function resolveHoistFromSpecs(specRows = [], fallbackObj = {}, context = {}) {
  const {
    defaultMake = 'Malgudi',
    defaultCapacity = 1,
    defaultLift = 3,
    defaultQty = 1,
    flangeWidth = '',
    isWire = false,
    items = [],
    savedRates = getSavedHoistRates()
  } = context;

  const specMap = {};
  for (const row of Array.isArray(specRows) ? specRows : []) {
    if (row?.key) specMap[String(row.key).trim().toLowerCase()] = String(row.value ?? '').trim();
  }

  const sModel = specMap['model no.'] || specMap['model'] || '';
  const sSwl = specMap['load capacity (swl)'] || specMap['capacity'] || specMap['swl'] || '';
  const sHol = specMap['height of clear lift'] || specMap['hol'] || specMap['lift'] || '';
  const sMnt = specMap['mounting'] || specMap['trolley / suspension'] || specMap['trolley'] || fallbackObj.label || '';
  const sMakeRaw = specMap['make'] || specMap['hoist make'] || fallbackObj.make || '';

  const sMake = /carl/i.test(sMakeRaw)
    ? 'Carlstahl'
    : (/malgudi|tej|loadmate|unison/i.test(sMakeRaw) ? 'Malgudi' : defaultMake);

  const parseSwlTonnes = (raw) => {
    const clean = String(raw || '').replace(/,/g, '').trim();
    const m = clean.match(/(\d+(?:\.\d+)?)\s*(kg|kgs|t|ton|tons|tonne|tonnes|mt)?/i);
    if (!m) return 0;
    const val = Number(m[1]);
    if (!Number.isFinite(val) || val <= 0) return 0;
    const unit = (m[2] || '').toLowerCase();
    return unit.startsWith('kg') ? val / 1000 : (val >= 50 ? val / 1000 : val);
  };

  const parsedCap = parseSwlTonnes(sSwl) || Number(fallbackObj.capacity) || Number(defaultCapacity) || 1;
  const parsedHol = parseFloat(String(sHol || '').replace(/[^0-9.]/g, '')) || Number(fallbackObj.hol) || Number(defaultLift) || 3;
  const qty = Math.max(1, Number(fallbackObj.qty) || Number(defaultQty) || 1);

  const allOpts = getQuotationHoistOptions({
    make: sMake,
    capacity: parsedCap,
    lift: parsedHol,
    flangeWidth
  });
  const liveOpts = allOpts.filter((o) => (isWire ? o.id.startsWith('wire-rope') : !o.id.startsWith('wire-rope')));

  const modelToken = sModel.trim().toLowerCase();
  const mntLow = sMnt.trim().toLowerCase();
  const modelMatches = (o) => {
    if (!modelToken) return false;
    const optModel = String(o.specs?.find((r) => /model/i.test(r.key))?.value || '').trim().toLowerCase();
    if (optModel && optModel === modelToken) return true;
    return String(o.id || '').toLowerCase().includes(modelToken) || String(o.title || '').toLowerCase().includes(modelToken);
  };
  const mntMatches = (o) => {
    if (!mntLow) return false;
    const l = String(o.label || '').toLowerCase();
    if (l.includes(mntLow) || mntLow.includes(l)) return true;
    if (/power|electric|motor/.test(mntLow)) return /power|electric|motor/.test(l);
    if (/manual|geared/.test(mntLow)) return /manual|geared/.test(l);
    if (/push/.test(mntLow)) return /push/.test(l);
    if (/single hole.*6-way/.test(mntLow)) return /single hole.*6-way/.test(l);
    if (/single hole.*4-way/.test(mntLow)) return /single hole.*4-way/.test(l);
    if (/single hole/.test(mntLow)) return /single hole/.test(l);
    if (/double hole.*6-way|lcs.*6-way/.test(mntLow)) return /double hole.*6-way/.test(l);
    if (/double hole.*4-way|lcs.*4-way/.test(mntLow)) return /double hole.*4-way/.test(l);
    if (/lcs|double|eye|suspension/.test(mntLow)) return /lcs|double|eye|suspension/.test(l);
    if (/hook/.test(mntLow)) return /hook/.test(l);
    return false;
  };

  let matchedOpt = (fallbackObj.id && liveOpts.find((o) => o.id === fallbackObj.id)) || null;
  if (!matchedOpt && modelToken) {
    matchedOpt =
      liveOpts.find((o) => modelMatches(o) && mntMatches(o)) ||
      liveOpts.find((o) => modelMatches(o)) ||
      null;
  }
  if (!matchedOpt && fallbackObj.title) {
    matchedOpt = liveOpts.find((o) => o.title === fallbackObj.title) || null;
  }
  if (!matchedOpt && !modelToken) {
    matchedOpt =
      liveOpts.find((o) => mntMatches(o) && o.rate != null) ||
      liveOpts.find((o) => o.rate != null) ||
      liveOpts[0] ||
      null;
  }

  // Also check commercial items if matched model has no catalog rate (e.g. D Series)
  const matchingItem = (!matchedOpt?.rate && Array.isArray(items))
    ? items.find((it) => {
        const hay = `${it?.itemName || ''} ${it?.description || ''}`.toLowerCase();
        if (modelToken && hay.includes(modelToken)) return Number(it.unitPrice) > 0;
        if (fallbackObj.title && hay.includes(String(fallbackObj.title).toLowerCase())) return Number(it.unitPrice) > 0;
        return false;
      })
    : null;

  const entryCapText = parsedCap < 1 ? `${Math.round(parsedCap * 1000)} Kg` : `${parsedCap}T`;
  const catalogRate = matchedOpt?.rate != null ? Number(matchedOpt.rate) : null;
  const fallbackRate = fallbackObj.rate != null && Number(fallbackObj.rate) > 0 ? Number(fallbackObj.rate) : null;
  const existingItemPrice = matchingItem ? Number(matchingItem.unitPrice) : null;
  const matchedModelToken = String(matchedOpt?.specs?.find((r) => /model/i.test(r.key))?.value || sModel || '').trim().toLowerCase();
  const savedRateRaw = savedRates?.[matchedModelToken]
    ?? savedRates?.[modelToken]
    ?? savedRates?.[String(matchedOpt?.id || '').toLowerCase()]
    ?? savedRates?.[String(fallbackObj.id || '').toLowerCase()]
    ?? null;
  const savedRate = savedRateRaw != null && Number(savedRateRaw) > 0 ? Number(savedRateRaw) : null;
  const baseUnitRate = catalogRate ?? fallbackRate ?? existingItemPrice ?? savedRate ?? 0;

  return {
    id: matchedOpt?.id || fallbackObj.id || `${sModel || fallbackObj.title || 'hoist'}-${sMnt}`,
    modelNo: String(matchedOpt?.specs?.find((r) => /model/i.test(r.key))?.value || sModel || ''),
    title: matchedOpt?.title || fallbackObj.title || (sModel ? `${isWire ? 'Electric Wire Rope Hoist' : 'Electric Chain Hoist'} - ${sModel}` : (isWire ? `Wire Rope Hoist ${entryCapText}` : `Chain Hoist ${entryCapText}`)),
    mounting: matchedOpt?.label || sMnt || '',
    make: sMake,
    capacity: parsedCap,
    capText: entryCapText,
    hol: parsedHol,
    qty,
    baseLift: matchedOpt?.baseLift ?? fallbackObj.baseLift ?? 3,
    baseRate: catalogRate != null ? (matchedOpt?.baseRate ?? catalogRate) : (fallbackObj.baseRate ?? baseUnitRate),
    perMtr: matchedOpt?.perMtr ?? fallbackObj.perMtr ?? 0,
    baseUnitRate,
    hasCatalogRate: catalogRate != null,
    fromExistingItem: catalogRate == null && fallbackRate == null && existingItemPrice != null,
    fromSavedRate: catalogRate == null && fallbackRate == null && existingItemPrice == null && savedRate != null,
    hasExplicitModel: Boolean(modelToken || matchedOpt)
  };
}
