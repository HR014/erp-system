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
