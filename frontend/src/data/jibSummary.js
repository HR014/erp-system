// Key jib crane details for the price schedule, read from the technical sheet.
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

export function getJibDetailsText(specs = []) {
  const list = Array.isArray(specs) ? specs : [];
  return [
    ['Capacity', formatCapacity(pick(list, 'Crane Capacity (SWL)', 'Capacity', 'Load Capacity'))],
    ['Span', pick(list, 'Span / Outreach', 'Span / Arm Length', 'Span')],
    ['HOL', pick(list, 'Height of Lift', 'Lifting Height', 'Height of Clear Lift')],
    ['Rotation', formatRotation(pick(list, 'Rotation', 'Rotation Angle'), pick(list, 'Rotation (Slewing)', 'Rotation Drive'))],
    ['Hoist Make', pick(list, 'Hoist Make')],
  ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join(' | ');
}

// The crane's own line, not installation or transport. -1 when there is none.
export function findJibItemIndex(items = []) {
  return items.findIndex(({ itemName }) =>
    /jib/i.test(itemName || '') && !/^(?:installation|erection|transport|commissioning)/i.test(itemName || ''));
}

// What the approximate jib price depends on, read from the technical sheet.
export function getJibCostInputs(specs = []) {
  const list = Array.isArray(specs) ? specs : [];
  const number = (text) => Number(String(text).replace(/,/g, '').match(/\d+(?:\.\d+)?/)?.[0]) || 0;
  const capacity = pick(list, 'Crane Capacity (SWL)', 'Capacity', 'Load Capacity');
  const size = number(capacity);
  const mode = (...keys) => (/motor|power/i.test(pick(list, ...keys)) ? 'motorised' : 'manual');
  const make = pick(list, 'Hoist Make');
  return {
    capacityKg: /kg/i.test(capacity) || size > 100 ? size : size * 1000,
    span: number(pick(list, 'Span / Outreach', 'Span / Arm Length', 'Span')),
    hol: number(pick(list, 'Height of Lift', 'Lifting Height', 'Height of Clear Lift')),
    rotation: mode('Rotation (Slewing)', 'Rotation Drive'),
    crossTravel: mode('Cross Travel', 'Hoist Cross Travel'),
    hoist: /customer|client|no hoist/i.test(make) ? 'none' : /malgudi/i.test(make) ? 'malgudi' : 'carlstahl',
  };
}
