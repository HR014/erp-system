import { parseHoistCapacityTonnes } from './quotationRfq.js';
import { buildHoistSpecs, HOIST_CATALOG } from './craneTemplates.js';
import rows from './craftsmanChainSpecs.json';
import { craftsmanVariants } from './craftsmanVariants.js';

const craftsmanChain = craftsmanVariants(rows);

// Carl Stahl Craftsman E-Series price list (Base = 3m lift, plus extra per-meter chain/cable).
const carlstahlESeries = [
  { kg: 250, model: 'ES 2X', perMtr: 3090, singleHole: true, doubleHole: true, hook: 95151, eye: 92505, eye4: 106942.5, eye6: 116203.5, manual: 101104, power4: 144984, power6: 152260 },
  { kg: 500, model: 'ES 3', perMtr: 3090, singleHole: true, doubleHole: true, hook: 100443, eye: 97797, eye4: 112234.5, eye6: 121495.5, manual: 106396.5, power4: 150276, power6: 157552.5 },
  { kg: 1000, model: 'ES 4', perMtr: 3090, singleHole: false, doubleHole: true, hook: 161679, eye: 161679, eye4: 176389.5, eye6: 185829, manual: 177177, power4: 220888.5, power6: 228301.5 },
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

  const ePrice = carlstahlESeries.find((e) => e.kg === kg);
  const carlLift = meters > 0 ? meters : 3;
  const carlCalc = (base) => (base != null ? Math.round(base + Math.max(0, carlLift - 3) * (ePrice?.perMtr || 0)) : null);

  const options = make === 'Carlstahl'
    ? (ePrice
        ? [
            ['Hook mounted (2-Way Pendant)', ePrice.hook],
            ...(ePrice.singleHole ? [
              ['LCS Single Hole (2-Way Pendant)', ePrice.eye],
              ...(ePrice.eye4 != null ? [['LCS Single Hole (4-Way Pendant)', ePrice.eye4]] : []),
              ...(ePrice.eye6 != null ? [['LCS Single Hole (6-Way Pendant)', ePrice.eye6]] : [])
            ] : []),
            ...(ePrice.doubleHole ? [
              ['LCS Double Hole (2-Way Pendant)', ePrice.eye],
              ...(ePrice.eye4 != null ? [['LCS Double Hole (4-Way Pendant)', ePrice.eye4]] : []),
              ...(ePrice.eye6 != null ? [['LCS Double Hole (6-Way Pendant)', ePrice.eye6]] : [])
            ] : []),
            ['Manual / Geared trolley (2-Way Pendant)', ePrice.manual],
            ['Electric / Power trolley (4-Way Pendant)', ePrice.power4],
            ...(ePrice.power6 != null ? [['Electric / Power trolley (6-Way Pendant)', ePrice.power6]] : [])
          ].map(([mounting, base]) => {
            const matchedSpec = craftsmanChain.find((m) => m.kg === kg);
            return chain('E Series', ePrice.model, 3, mounting, carlCalc(base), matchedSpec?.specs || {}, {
              baseLift: 3,
              baseRate: base,
              perMtr: ePrice.perMtr
            });
          })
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
              return chain('Loadmate (EURO / SE)', model, stdLift, mounting, rate, {}, {
                baseLift: stdLift,
                baseRate: baseTotal,
                perMtr: extraLift
              });
            });
        })
      ];

  const wireRates = HOIST_CATALOG[make]?.[kg / 1000];
  if (wireRates) {
    const specs = buildHoistSpecs({ capacity: kg / 1000, hol: meters, hoistMake: make, flangeWidth })
      .map((row) => row.key === 'Make' ? { ...row, value: makeLabel }
        : row.key === 'Height of Clear Lift' && !meters ? { ...row, value: 'N/A' } : row);
    options.push({
      id: 'wire-rope',
      label: 'Electric Wire Rope Hoist',
      title: 'Electric Wire Rope Hoist',
      rate: wireRates[meters] ?? null,
      specs
    });
  }
  return options;
}
