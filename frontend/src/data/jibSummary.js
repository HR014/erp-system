// Key jib crane details for the commercial page, read from the technical sheet
// so both pages always show the same values.
const pick = (specs, ...keys) => {
  for (const key of keys) {
    const value = String(specs.find((s) => String(s.key || '').trim().toLowerCase() === key.toLowerCase())?.value ?? '').trim();
    if (value && !/^(-|na|n\/a|will be confirmed|tbc)$/i.test(value)) return value;
  }
  return '';
};

const formatCapacity = (value) => {
  const kg = value.match(/^([\d,.]+)\s*kgs?$/i);
  return kg ? `${Number(kg[1].replace(/,/g, '')) / 1000} Ton` : value;
};

const formatRotation = (angle, drive) => {
  const degrees = angle.replace(/\s*(?:degrees?|deg\.?)/i, '°');
  const mode = /motor|power/i.test(drive) ? 'Motorized' : /manual/i.test(drive) ? 'Manual' : '';
  return [degrees, mode].filter(Boolean).join(' ');
};

export function getJibSummary(specs = []) {
  const list = Array.isArray(specs) ? specs : [];
  return [
    ['Capacity (SWL)', formatCapacity(pick(list, 'Crane Capacity (SWL)', 'Capacity', 'Load Capacity'))],
    ['Span / Arm Length', pick(list, 'Span / Outreach', 'Span / Arm Length', 'Span')],
    ['Height of Lift (HOL)', pick(list, 'Height of Lift', 'Lifting Height', 'Height of Clear Lift')],
    ['Rotation', formatRotation(pick(list, 'Rotation', 'Rotation Angle'), pick(list, 'Rotation (Slewing)', 'Rotation Drive'))],
    ['Hoist Make', pick(list, 'Hoist Make')],
  ].filter(([, value]) => value).map(([label, value]) => ({ label, value }));
}
