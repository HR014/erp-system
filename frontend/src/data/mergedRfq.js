// A quotation can hold more than one RFQ. The first is the main one; each other is a technical
// sheet whose title and price rows end with its lead reference, e.g. "(LEAD-3056)".
export const mergedRef = (sheet) =>
  sheet?.rfqRef || String(sheet?.title || '').match(/\((LEAD-[^()]+)\)\s*$/)?.[1] || '';

export const isRowOf = (item, ref) => String(item?.itemName || '').trim().endsWith(`(${ref})`);

export const mergedTitle = (type, cap, ref) => `${type}${cap ? ` - ${cap}T` : ''} (${ref})`;

const firstNumber = (value) => {
  const match = String(value ?? '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : '';
};

const hoistMakeKey = (value) =>
  /carl\s*stahl|craftsman/i.test(value) ? 'Carlstahl' : /malgudi/i.test(value) ? 'Malgudi' : '';

// Sheets saved before the RFQ switch existed have no `calc`, so read their values from the sheet rows.
export function mergedInputs(sheet) {
  const row = (key) => (sheet.specs || []).find((spec) => spec.key === key)?.value ?? '';
  const title = String(sheet.title || '');
  return {
    type: /DGEOT|double girder/i.test(title)
      ? 'Double Girder EOT (DGEOT)'
      : /EOT/i.test(title) ? 'Single Girder EOT (SGEOT)' : '',
    cap: firstNumber(row('Capacity')),
    span: firstNumber(row('Span')),
    hol: firstNumber(row('Height of Lift')),
    bay: firstNumber(row('Bay Length')),
    qty: Number(sheet.qty) || firstNumber(row('Qty')) || 1,
    hoistMake: hoistMakeKey(row('Hoist Make')),
    ...sheet.calc
  };
}

const compared = [
  ['cap', 'Capacity', ' T'], ['span', 'Span', ' m'], ['hol', 'Height of lift', ' m'],
  ['bay', 'Bay length', ' m'], ['qty', 'Quantity', ''], ['hoistMake', 'Hoist make', '']
];

// Values the RFQ states that differ from the quotation. Anything the RFQ leaves blank is ignored.
export const rfqDifferences = (current, rfq) =>
  compared
    .filter(([key]) => rfq[key] !== '' && rfq[key] != null && String(rfq[key]) !== String(current[key] ?? ''))
    .map(([key, label, unit]) => ({ key, label, rfq: `${rfq[key]}${unit}`, value: rfq[key] }));

// Lead numbers repeat every financial year, so prefer the lead of the same customer.
export function findLinkedLead(leads, ref, customerName, getSr) {
  const sr = String(ref || '').replace(/^LEAD-/i, '').trim();
  if (!sr) return null;
  const matches = leads.filter((lead) => getSr(lead) === sr);
  const name = String(customerName || '').trim().toLowerCase();
  return matches.find((lead) =>
    String(lead['Company Name'] || lead.Company || '').trim().toLowerCase() === name) || matches[0] || null;
}
