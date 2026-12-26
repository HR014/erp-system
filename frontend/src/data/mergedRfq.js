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

const same = (a, b) => String(a ?? '') === String(b ?? '');

// Quotation values that differ from the RFQ. `missing` means the RFQ form was left blank there.
// The crane type is compared only between single and double girder EOT cranes.
export function rfqDifferences(current, rfq, hasForm = false) {
  const list = compared.flatMap(([key, label, unit]) => {
    const blank = rfq[key] === '' || rfq[key] == null;
    const filled = key === 'hoistMake' ? Boolean(current[key]) : Number(current[key]) > 0;
    if (same(rfq[key], current[key]) || (blank && !(hasForm && filled))) return [];
    return [{
      key, label, missing: blank, value: rfq[key], current: current[key], canSend: filled,
      rfq: `${rfq[key]}${unit}`, quote: `${current[key]}${unit}`
    }];
  });
  if (/EOT/.test(rfq.type || '') && /EOT/.test(current.type || '') && rfq.type !== current.type) {
    list.push({
      key: 'type', label: 'Crane type', missing: false, value: rfq.type, current: current.type, canSend: true,
      rfq: rfq.type, quote: current.type
    });
  }
  return list;
}

// Lead numbers repeat every financial year, so prefer the lead of the same customer.
export function findLinkedLead(leads, ref, customerName, getSr) {
  const sr = String(ref || '').replace(/^LEAD-/i, '').trim();
  if (!sr) return null;
  const matches = leads.filter((lead) => getSr(lead) === sr);
  const name = String(customerName || '').trim().toLowerCase();
  return matches.find((lead) =>
    String(lead['Company Name'] || lead.Company || '').trim().toLowerCase() === name) || matches[0] || null;
}

const trackerFields = {
  cap: { keys: ['swl'], labels: ['SWL', 'Capacity', 'Cap'], format: (v) => `${v}T` },
  span: { keys: ['span'], labels: ['Span'], format: (v) => `${v}m` },
  hol: { keys: ['hol', 'height'], labels: ['HOL', 'Height'], format: (v) => `${v}m` },
  bay: { keys: ['travel', 'bay'], labels: ['Travel', 'Bay'], format: (v) => `${v}m` },
  qty: { keys: ['qty'], labels: ['Qty'], format: String },
  hoistMake: {
    keys: ['hoistMake', 'make'], labels: ['Hoist Make'],
    format: (v) => ({ Carlstahl: 'Carl Stahl Craftsman Make', Malgudi: 'Malgudi Make' }[v] || v)
  }
};
const eotName = (type) => `${/DGEOT/.test(type) ? 'Double' : 'Single'} Girder EOT Crane`;

const setLabel = (text, labels, value, append) => {
  let found = false;
  const parts = String(text || '').split('|').map((part) => {
    const label = part.match(/^\s*([^:]+?)\s*:/)?.[1];
    if (found || !labels.some((name) => name.toLowerCase() === label?.toLowerCase())) return part.trim();
    found = true;
    return `${label.trim()}: ${value}`;
  });
  if (!found && append) parts.push(`${labels[0]}: ${value}`);
  return parts.filter(Boolean).join(' | ');
};

// Lead tracker update for quotation values that differ from the RFQ. Every other RFQ detail is kept.
export function leadPatchFromQuotation(lead, differences) {
  const type = lead.rfqDetails?.equipType;
  const structured = lead.rfqDetails?.[type];
  const details = structured ? { ...structured } : null;
  let specs = lead['Capacity / Specs'] || '';
  let remarks = lead.Remarks || '';
  const patch = {};
  for (const { key, current } of differences) {
    if (key === 'type') {
      patch['Product Type'] = eotName(current);
      if (details) details.subtype = patch['Product Type'];
      continue;
    }
    const field = trackerFields[key];
    const value = field.format(current);
    if (details) details[field.keys.find((name) => name in details) || field.keys[0]] = value;
    specs = setLabel(specs, field.labels, value, true);
    if (key === 'hoistMake') remarks = setLabel(remarks, field.labels, value, false);
    // A jib RFQ with the hoist in customer scope would otherwise keep hiding the new make.
    if (key === 'hoistMake' && type === 'jib' && details?.scope?.hoist) {
      details.scope = { ...details.scope, hoist: /customer/i.test(value) ? 'Customer Scope' : 'Vendor Scope' };
    }
  }
  if (specs !== (lead['Capacity / Specs'] || '')) patch['Capacity / Specs'] = specs;
  if (differences.some(({ key }) => key === 'hoistMake') && remarks) patch.Remarks = remarks;
  if (details) patch.rfqDetails = { ...lead.rfqDetails, [type]: details };
  return patch;
}

// Splits a quotation's value between its RFQs so the lead tracker does not count it twice.
export function splitQuotationValue(items, subtotal, value, refs) {
  const others = {};
  let left = value;
  for (const ref of refs) {
    const sum = items.filter((item) => isRowOf(item, ref))
      .reduce((total, item) => total + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
    const share = subtotal > 0 ? Math.round((sum / subtotal) * value * 100) / 100 : 0;
    if (share > 0) {
      others[ref] = share;
      left -= share;
    }
  }
  return { main: Math.round(left * 100) / 100, others };
}
