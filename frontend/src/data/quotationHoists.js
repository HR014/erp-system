import { parseHoistCapacityTonnes } from './quotationRfq.js';
import { buildHoistSpecs, HOIST_CATALOG } from './craneTemplates.js';
import rows from './craftsmanChainSpecs.json';
import { craftsmanVariants } from './craftsmanVariants.js';

const craftsmanChain = craftsmanVariants(rows);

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
  const chain = (series, model, standardLift, mounting, rate, details = {}) => {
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
      specs: Object.entries(specs).filter(([, value]) => value).map(([key, value]) => ({ key, value }))
    };
  };

  const options = make === 'Carlstahl'
    ? craftsmanChain.filter((model) => model.kg === kg).map(({ model, configuration, lift: standardLift, specs }) =>
      chain((/^CA/.test(model) ? 'D Series / ' : 'E Series / ') + configuration, model, standardLift, '', null, specs))
    : [
        ...tchModels.filter(([size]) => size === kg).flatMap(([, model, speed, falls, base, manual, motorized]) =>
          [[hook, 0], ['Manual trolley', manual], [electric, motorized]].map(([mounting, addOn]) =>
            chain('TCH', model, 4, mounting, meters === 4 ? base + addOn : null, {
              'Lifting speed fast/slow': `${speed} m/min`,
              'No. of Falls': String(falls),
              'Control Supply': '48 V',
              'Power Supply': '415 V, 50 Hz, 3 phase',
              ...(mounting === electric ? { 'Travel Speed': '18 m/min' } : {})
            }))),
        ...euroModels.filter(([size]) => size === kg).flatMap(([, model, base, push, geared, motorized, extraLift]) =>
          [[hook, 0], ['Push-pull trolley', push], ['Geared trolley (3 m control chain)', geared], [electric, motorized]]
            .map(([mounting, addOn]) => chain('EURO / SE', model, 6, mounting,
              meters > 0 ? base + addOn + Math.max(0, meters - 6) * extraLift : null)))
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
