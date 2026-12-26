// Standard jib crane technical sheet, in the layout of Malgudi's own jib quotations.
// RFQ values go in as given, hoist data comes from the catalogues, and what nobody has given stays blank.
import { buildJibCraneSpecs } from './craneTemplates.js';
import { HOIST_DB } from './technicalSheetRef.js';

const STRUCTURE = 'Jib Crane Structure';
const HOIST = 'Hoist';
const LIFTING_MOTOR = 'Motor Specification - Lifting';
const TRAVEL_MOTOR = 'Motor Specification - Cross Travel';
export const ROTATION_MOTOR = 'Motor Specification - Rotation';
const TO_CONFIRM = 'Will be confirmed';
const SUPPLY = '415±10% Volts, 3 Phase, 50±5% Hz, AC Supply';
const CONTROL_SUPPLY = 'Contactor 24 Volts AC (as Standard)';

// Rotation motor by crane capacity (tonnes), as used in past jib quotations.
const ROTATION_MOTORS = { 1: '0.75 kW', 2: '1.1 kW', 3: '1.5 kW', 3.2: '1.5 kW', 5: '1.1 kW' };

// Malgudi Make electric chain hoists, by rated capacity in kg.
const MALGUDI_CHAIN = {
  250: { speed: '7.8 m/min', motor: '0.75 kW', falls: '1', chain: '6.3 mm', ctMotor: '0.4 kW' },
  500: { speed: '6.8 m/min', motor: '1.1 kW', falls: '1', chain: '7.1 mm', ctMotor: '0.4 kW' },
  1000: { speed: '7.2 m/min', motor: '1.5 kW', falls: '1', chain: '8 mm', ctMotor: '0.4 kW' },
  2000: { speed: '3.6 m/min', motor: '1.5 kW', falls: '2', chain: '8 mm', ctMotor: '0.4 kW' },
  3000: { speed: '5.4 m/min', motor: '3 kW', falls: '1', chain: '11.2 mm', ctMotor: '0.4 kW' },
  5000: { speed: '2.7 m/min', motor: '3 kW', falls: '2', chain: '11.2 mm', ctMotor: '0.75 kW' },
};

const text = (value) => String(value ?? '').trim();

export const jibDrive = (value) => {
  const raw = text(value);
  if (/motor|power|electric/i.test(raw)) return 'Motorized';
  if (/manual|push|hand|geared/i.test(raw)) return 'Manual';
  return /^n\s*\/?\s*a$/i.test(raw) ? 'N/A' : '';
};

const withUnit = (value, unit) => (Number(value) > 0 ? `${value} ${unit}` : '');

const makeKind = (make) =>
  /both/i.test(make) ? '' : /carl\s*stahl|craftsman/i.test(make) ? 'Carlstahl' : /malgudi/i.test(make) ? 'Malgudi' : '';

const makeLabel = (make) =>
  ({ Carlstahl: 'Carl Stahl Craftsman', Malgudi: 'Malgudi Make' })[makeKind(make)] || text(make);

function findHoist(make, kg, hol, chainCatalog) {
  if (!(kg > 0)) return null;
  if (makeKind(make) === 'Malgudi') {
    const rated = Object.keys(MALGUDI_CHAIN).map(Number).sort((a, b) => a - b).find((size) => size >= kg);
    const data = MALGUDI_CHAIN[rated];
    return data ? { type: 'Electric Chain Hoist', model: TO_CONFIRM, rated, ...data, ctSpeed: '10 m/min' } : null;
  }
  if (makeKind(make) !== 'Carlstahl') return null;

  if (kg <= 3200) {
    // Two-speed contactor hoists with the 25/6 m/min trolley. At 1 T the ES4e is the usual jib hoist.
    const rows = chainCatalog
      .filter((row) => row.kg >= kg && /^ES/.test(row.model) && /^Contactor \/ Cross travel V1$/.test(row.configuration))
      .sort((a, b) => a.kg - b.kg || Number(/^ES4e/.test(b.model)) - Number(/^ES4e/.test(a.model)));
    const row = rows[0];
    if (!row) return null;
    const get = (pattern) => text(Object.entries(row.specs).find(([key]) => pattern.test(key))?.[1]);
    const perMin = (value) => (value ? `${value.replace(/\s*\/\s*/g, '/')} m/min` : '');
    const weight = get(/^Hoist Weight/);
    return {
      type: 'Electric Chain Hoist',
      model: row.model,
      rated: row.kg,
      speed: perMin(get(/^Lifting Speed/)),
      duty: get(/^Class of Duty/),
      headRoom: withUnit(get(/^Head Room/), 'mm'),
      chain: get(/^Chain/).replace(/\s*DAT Type$/, ' (BS EN818-7) DAT Type'),
      falls: get(/^No\. of Falls/),
      weight: weight && `${weight} Kg${Number(hol) > row.lift ? ` (with ${row.lift} m lift)` : ''}`,
      ambient: get(/^Ambient/),
      hook: get(/^Hook/),
      overload: get(/^Overload/),
      motor: get(/^Hoisting Motor Power/),
      enclosure: get(/^Motor Enclosure/),
      ctSpeed: perMin(get(/^Cross Travel V1/)),
      ctMotor: get(/^Cross Travel Motor/),
      ctBrake: get(/^Cross Travel Brake/),
    };
  }

  const row = HOIST_DB.filter((hoist) => hoist.option === 'CS-ROPE' && hoist.capacity * 1000 >= kg)
    .sort((a, b) => a.capacity - b.capacity)[0];
  if (!row) return null;
  const size = row.holVariants?.find((variant) => (Number(hol) || 6) <= variant.maxHol);
  return {
    type: 'Electric Wire Rope Hoist',
    model: row.model,
    rated: row.capacity * 1000,
    speed: `${row.mainSpeed}/${row.microSpeed} m/min`,
    duty: '2m / M5',
    headRoom: withUnit(size?.headroomMm, 'mm') || TO_CONFIRM,
    rope: `${row.ropeDiaMm} mm`,
    falls: row.reeving,
    weight: withUnit(size?.hoistWtKg, 'Kg') || TO_CONFIRM,
    motor: row.motorText || `${row.motorKw} kW`,
    ctSpeed: row.ctSpeed,
    ctMotor: size?.ctMotor || row.ctMotor,
  };
}

const rowsOf = (group, entries) =>
  entries.filter(([, value]) => value).map(([key, value]) => ({ key, value, group }));

function hoistRows(hoist, { hol, crossTravel, location }) {
  if (!hoist) return [];
  return [
    ...rowsOf(HOIST, [
      ['Hoist Type', hoist.type],
      ['Model No.', hoist.model],
      ['Load Capacity', `${hoist.rated} Kg`],
      ['Height of Clear Lift', withUnit(hol, 'm')],
      ['Lifting Speed', hoist.speed],
      ['Travel Speed', crossTravel === 'Motorized' ? hoist.ctSpeed : crossTravel === 'Manual' ? 'Manual' : ''],
      ['Class of Duty (FEM / ISO)', hoist.duty],
      ['Head Room', hoist.headRoom],
      ['Chain', hoist.chain],
      ['Rope Diameter', hoist.rope],
      ['No. of Falls', hoist.falls],
      ['Ambient Temp.', hoist.ambient],
      ['Application', location],
      ['Gear Box', 'Helical Gearbox'],
      ['Hook', hoist.hook || 'Single shank swivelling type hook mounted on anti-frictional thrust bearing'],
      ['Bearings', 'Anti-friction ball / roller bearings'],
      ['Over Travel Limit', 'Electrical Limit Switch'],
      ['Over Load Protection', hoist.overload],
      ['Hoist Weight', hoist.weight],
    ]),
    ...rowsOf(LIFTING_MOTOR, [
      ['Lifting Motor Power', hoist.motor],
      ['Power Supply', SUPPLY],
      ['Control Supply', CONTROL_SUPPLY],
      ['Motor Enclosure', hoist.enclosure],
      ['Hoist Brake Type', 'Electromagnetic Disc Brake - DC'],
    ]),
    ...(crossTravel === 'Motorized'
      ? rowsOf(TRAVEL_MOTOR, [
          ['Travel Motor Power', hoist.ctMotor],
          ['Travel Power Supply', SUPPLY],
          ['Travel Control Supply', CONTROL_SUPPLY],
          ['Travel Drive Brake Type', hoist.ctBrake],
        ])
      : []),
  ];
}

export function buildJibSheet(inputs = {}, chainCatalog = []) {
  const { cap, span, hol, qty, hoistMake = '', mount = '', angle = '', control = '', location = '' } = inputs;
  const rotation = jibDrive(inputs.rotation);
  const crossTravel = jibDrive(inputs.crossTravel);
  const degrees = text(angle).match(/\d+/)?.[0];
  const radio = /radio|remote|rrc/i.test(control);
  const wall = /wall/i.test(mount);
  const values = {
    'Type of Crane': text(mount) || 'Jib Crane',
    'Crane Capacity (SWL)': withUnit(cap, 'Ton'),
    'Span / Arm Length': withUnit(span, 'm'),
    'Total Height': TO_CONFIRM,
    'Lifting Height': withUnit(hol, 'm'),
    'Rotation Angle': degrees ? `${degrees} degrees`
      : rotation === 'Motorized' ? '350 degrees' : rotation === 'Manual' ? '270 degrees' : '',
    Operation: radio ? 'Radio Remote Control'
      : !text(control) || /pend/i.test(control) ? 'From Floor Through Pendant Push Button Control' : text(control),
    Location: text(location) || 'Indoor',
    'Hoist Cross Travel': crossTravel,
    'Rotation Drive': rotation,
    'RRC (Radio Remote Control)': radio ? 'Included' : 'N/A',
    'Hoist Make': makeLabel(hoistMake),
    ...(wall ? { Column: 'N/A (wall mounted)' } : {}),
  };
  const base = buildJibCraneSpecs({ rotation: rotation || 'Manual' })
    .filter((row) => row.group !== ROTATION_MOTOR)
    .map((row) => (Object.hasOwn(values, row.key) ? { ...row, value: values[row.key] } : row));
  return [
    ...base.filter((row) => !row.group),
    { key: 'Qty', value: Number(qty) > 0 ? String(qty) : '' },
    ...base.filter((row) => row.group === STRUCTURE),
    ...hoistRows(findHoist(hoistMake, Math.round(Number(cap) * 1000), hol, chainCatalog), { hol, crossTravel, location: values.Location }),
    ...(rotation === 'Motorized'
      ? rowsOf(ROTATION_MOTOR, [
          ['Rotation Speed', '0.5 to 1 RPM'],
          ['Rotation Motor Power', ROTATION_MOTORS[Number(cap)] || TO_CONFIRM],
          ['Rotation Motor Make', 'SEW / Nord'],
        ])
      : []),
  ];
}

// The choices already on a sheet, so it can be filled again after one of them changes.
export function readJibSheet(specs = []) {
  const get = (key) => text(specs.find((row) => row.key === key)?.value);
  const type = get('Type of Crane');
  return {
    mount: /^jib crane$/i.test(type) ? '' : type,
    angle: get('Rotation Angle'),
    rotation: get('Rotation Drive'),
    crossTravel: get('Hoist Cross Travel'),
    control: get('Operation'),
    location: get('Location'),
  };
}

const idOf = (row) => `${row.group || ''}|${row.key}`;

// Moves a sheet from one standard version to the next. Values typed by the user, rows they
// added and rows they removed stay as they are.
export function refillJibSheet(current, before, after) {
  const now = new Map(current.map((row) => [idOf(row), row]));
  const old = new Map(before.map((row) => [idOf(row), row]));
  const next = new Set(after.map(idOf));
  const result = after.flatMap((row) => {
    const mine = now.get(idOf(row));
    const was = old.get(idOf(row));
    if (!mine) return was ? [] : [row];
    const typed = text(mine.value) && text(mine.value) !== text(was?.value);
    return [typed ? { ...row, ...mine } : { ...mine, ...row }];
  });
  for (const row of current) {
    const was = old.get(idOf(row));
    if (next.has(idOf(row)) || (was && text(was.value) === text(row.value))) continue;
    const last = result.findLastIndex((other) => (other.group || '') === (row.group || ''));
    result.splice(last < 0 ? result.length : last + 1, 0, row);
  }
  return result;
}

// What the RFQ did not say and the user still has to choose.
export const missingJibChoices = (specs = []) =>
  [
    ['Crane Capacity (SWL)', 'capacity'],
    ['Span / Arm Length', 'span'],
    ['Lifting Height', 'height of lift'],
    ['Rotation Drive', 'rotation'],
    ['Hoist Cross Travel', 'cross travel'],
    ['Hoist Make', 'hoist make'],
  ].filter(([key]) => !text(specs.find((row) => row.key === key)?.value)).map(([, label]) => label);

// Sizes that are given in the GA drawing, not in the quotation.
export const dropGaDetails = (specs = []) =>
  specs
    .filter(({ key }) => !/^(base plate|anchor bolts?|foundation|overturning moment|column height)/i.test(text(key)))
    .map((row) =>
      /^(column|arm)$/i.test(text(row.key)) && /\bOD\b|\bthk\b|\bISMB\s*\d/i.test(text(row.value)) ? { ...row, value: '' } : row);
