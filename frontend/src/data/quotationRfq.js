const text = (value) => String(value ?? '').trim();
const explicitNa = (value) => /^(?:n\s*[/.-]?\s*a|not applicable)$/i.test(text(value));

function numberWithUnits(value, kind) {
  const raw = text(value).replace(/,/g, '');
  if (explicitNa(raw)) return 0;
  const match = raw.match(/^(-?\d+(?:\.\d+)?|\.\d+)\s*([a-z.]*)$/i);
  if (!match) return '';
  const number = Number(match[1]);
  const unit = match[2].toLowerCase().replace(/\./g, '');
  if (number < 0) return '';
  if (kind === 'capacity') {
    if (/^(kg|kgs|kh|kilograms?)$/.test(unit)) return number / 1000;
    if (!/^(|t|ton|tons|tonne|tonnes|mt)$/.test(unit)) return '';
  }
  if (kind === 'length') {
    if (unit === 'mm') return number / 1000;
    if (unit === 'cm') return number / 100;
    if (!/^(|m|mt|mtr|mtrs|meters?|metres?)$/.test(unit)) return '';
  }
  if (kind === 'quantity' && (!/^(|nos?|sets?|units?)$/.test(unit) || !Number.isInteger(number))) return '';
  return number;
}

// Numeric RFQ capacities use tonnes. Explicit units are accepted in lookup text.
export const parseHoistCapacityTonnes = (value) => numberWithUnits(value, 'capacity');

export const emptyRfqInputs = () => ({
  cap: '', span: '', hol: '', bay: '', qty: '', hoistMake: '', flangeWidth: ''
});

export function readQuotationRfq(lead) {
  const rfq = lead.rfqDetails;
  const structured = rfq?.[rfq.equipType];
  const raw = text(lead['Capacity / Specs'] || lead.Remarks);
  const labels = new Map(raw.split(/[|\r\n;]+/).flatMap((part) => {
    const match = part.match(/^\s*(?:\d+[.)]\s*)?([^:]+):\s*(.*?)\s*$/);
    return match ? [[match[1].trim().toLowerCase(), match[2]]] : [];
  }));
  const read = (keys, aliases) => {
    for (const key of keys) {
      if (structured && Object.prototype.hasOwnProperty.call(structured, key)) return text(structured[key]);
    }
    return structured ? '' : aliases.map((alias) => labels.get(alias)).find(Boolean) || '';
  };
  const customerHoist = rfq?.equipType === 'jib' && /customer/i.test(text(structured?.scope?.hoist));
  const make = customerHoist ? 'Customer Scope' : (read(['hoistMake', 'make'], ['hoist make', 'make'])
    || (!structured ? labels.get('hoists')?.match(/\(([^()]+)\)/)?.[1] : ''));
  const angle = read(['angle'], ['angle', 'rotation angle']);
  const rotation = read(['rot'], ['rotation drive', 'rotation type']) || angle.match(/\(([^()]+)\)/)?.[1] || '';
  const capacity = read(['swl'], ['swl', 'cap', 'capacity', 'crane capacity'])
    || (!structured && /^\d+(?:\.\d+)?\s*(?:kg|kgs|mt|tons?|t)$/i.test(raw) ? raw : '');
  const flange = read(['beamMm'], ['flange', 'flange width', 'beam flange width']);
  return {
    inputs: {
      cap: parseHoistCapacityTonnes(capacity),
      span: numberWithUnits(read(['span'], ['span', 'arm span', 'span/width', 'span / width']), 'length'),
      hol: numberWithUnits(read(['hol', 'height'], ['hol', 'lifting height', 'height of lift', 'height', 'lift']), 'length'),
      bay: numberWithUnits(read(['bay', 'travel'], ['bay', 'bay length', 'travel', 'travel length']), 'length'),
      qty: numberWithUnits(read(['qty'], ['qty', 'quantity']), 'quantity'),
      hoistMake: /carl\s*stahl|craftsman/i.test(make) ? 'Carlstahl' : /malgudi/i.test(make) ? 'Malgudi' : make || '',
      flangeWidth: flange || ''
    },
    rotation,
    specValues: {
      'Type of Crane': read(['subtype'], ['type of crane']),
      'Rotation Drive': rotation,
      'Rotation Angle': angle.replace(/\s*\([^()]+\)\s*$/, ''),
      'Mounting': read(['mount'], ['mount', 'mounting']),
      'Operation': read(['ctrl', 'op'], ['control', 'op', 'operation']),
      'Location': read(['env', 'loc'], ['env', 'loc', 'location']),
      'Hoist Cross Travel': read(['trolley'], ['trolley', 'cross travel']),
      'Cross Travel': read(['ct', 'trolley'], ['ct drive', 'cross travel', 'trolley']),
      'Long Travel': read(['lt'], ['lt', 'long travel']),
      'Number of CT': read(['ctCount'], ['ct', 'number of ct']),
      'Number of Hoists': read(['hoistCount'], ['hoists', 'number of hoists']).replace(/\s*\([^()]+\)\s*$/, ''),
      'Hoist Make': make || '',
      ...(rfq?.equipType === 'kbk' ? {
        Column: text(structured?.scope?.col),
        'Cross Support Beam': text(structured?.scope?.crossbeam),
        'Runway Support Beam': text(structured?.scope?.runway),
        Hardware: text(structured?.scope?.hardware),
        'Surface Treatment': text(structured?.scope?.surface)
      } : {})
    }
  };
}
