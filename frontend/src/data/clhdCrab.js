// Carl Stahl Craftsman double girder crab CLHD 10 (10 T).
// Source: data sheet "DOUBLE GIRDER CRAB (CLHD 05 to CLHD 16)", April 2026, Rev-D.
const CLHD_10_LIFTS = [
  { lift: 6, gauge: 1250, hookI: 100, h: 690, weight: 940 },
  { lift: 6, gauge: 1400, hookI: 100, h: 690, weight: 955 },
  { lift: 9, gauge: 1400, hookI: 150, h: 690, weight: 980 },
  { lift: 9, gauge: 1800, hookI: 150, h: 690, weight: 1005 },
  { lift: 12, gauge: 1800, hookI: 200, h: 690, weight: 1030 },
  { lift: 12, gauge: 2400, hookI: 200, h: 1244, weight: 1150 },
  { lift: 18, gauge: 2240, hookI: 300, h: 1006, weight: 1200 },
];
const TO_CONFIRM = 'To be confirmed with Carl Stahl (above 18 m lift)';

/** Values that depend on the height of lift. Where the data sheet has two track gauges, both are shown in the same order. */
export function getClhd10LiftData(holM) {
  const lift = Number(holM) > 0 ? Number(holM) : 6;
  const model = CLHD_10_LIFTS.find((row) => row.lift >= lift);
  const rows = model ? CLHD_10_LIFTS.filter((row) => row.lift === model.lift) : [];
  const show = (key, unit) =>
    rows.length ? `${[...new Set(rows.map((row) => row[key]))].join(' / ')} ${unit}` : TO_CONFIRM;
  return {
    standardLift: model ? `${model.lift} m` : TO_CONFIRM,
    gauge: show('gauge', 'mm'),
    hookDisplacement: show('hookI', 'mm'),
    hookToRail: show('h', 'mm'),
    weight: show('weight', 'kg'),
  };
}

/** Full technical sheet of the CLHD 10 crab for hoist quotations. */
export function buildClhd10Specs({ hol, makeLabel }) {
  const data = getClhd10LiftData(hol);
  return [
    { key: 'Make', value: makeLabel },
    { key: 'Hoist Type', value: 'Double Girder Crab (Low Headroom, R-Series)' },
    { key: 'Model No.', value: 'CLHD 10' },
    { key: 'Load Capacity (SWL)', value: '10000 Kg (10 MT)' },
    { key: 'Height of Clear Lift', value: Number(hol) > 0 ? `${Number(hol)} Meters` : 'N/A' },
    { key: 'Standard Lift of Model', value: data.standardLift },
    { key: 'Class of Duty (FEM / ISO)', value: '2m / M5' },
    { key: 'Lifting speed', value: '1.2 ~ 4.7 m/min (VFD)' },
    { key: 'Lifting motor power', value: '9.2 kW' },
    { key: 'Wire Rope', value: '11 mm' },
    { key: 'No. of Falls', value: '4/1 Reeving' },
    { key: 'Cross travel speed', value: '5 ~ 20 m/min' },
    { key: 'Cross travel motor power', value: '0.55 kW x 2 Nos.' },
    { key: 'Track Gauge', value: data.gauge },
    { key: 'Wheel Diameter', value: '125 mm' },
    { key: 'Wheel Base', value: '1000 mm' },
    { key: 'CT Rail', value: 'Width 50 mm, minimum St 52-3' },
    { key: 'Head Room (C)', value: '400 mm (CT rail to hook)' },
    { key: 'Hook Displacement (I)', value: data.hookDisplacement },
    { key: 'Hook Centre to CT Rail (H)', value: data.hookToRail },
    { key: 'Hoist Weight', value: data.weight },
    { key: 'Power Supply', value: '415 Volts, 3 Phase, 50 Hz, AC Supply' },
    { key: 'Control Supply', value: 'VFD - 24 Volts DC' },
    { key: 'Insulation / Enclosure', value: 'F-Class / IP 55' },
    { key: 'Brake Type', value: 'Electromagnetic Disc Brake' },
    { key: 'Gear Box', value: 'Enclosed type, helical gear with oil lubrication' },
    { key: 'Hook', value: 'Single shank swivelling type' },
    { key: 'Up & Down Travel Limit', value: 'Rotary Limit Switch' },
    { key: 'Cross Travel Limit', value: 'Limit Switch (Cross Bar Type)' },
    { key: 'Overload Protection', value: 'VFD (Electronic)' },
    { key: 'Ambient Temp.', value: '50°C Max' },
    { key: 'Application', value: 'Indoor' },
  ];
}
