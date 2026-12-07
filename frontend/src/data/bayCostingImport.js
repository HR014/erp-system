const money = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const text = String(value ?? '').trim().replace(/\b(?:INR|Rs\.?)\s*/gi, '').replace(/[₹,\s]/g, '');
  if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  return Number(text);
};

function costingColumns(row) {
  const headings = row.map((value) => String(value ?? '').toLowerCase().replace(/[^a-z]/g, ''));
  const bay = headings.findIndex((name) => /^(?:bay|bayno|bayname|area|areaname|location)$/.test(name));
  const length = headings.findIndex((name) => /^(?:length|lengthm|lengthmtr|runwaylength|baylength)$/.test(name));
  const span = headings.findIndex((name) => /^span/.test(name));
  const capacity = headings.findIndex((name) => /^(?:capacity|capacityt|capacitymt|swl)$/.test(name));
  const lift = headings.findIndex((name) => /^(?:height|heightm|heightoflift|lift|liftheight|hol)$/.test(name));
  const supply = headings.findIndex((name) => /^(?:supply|supplyrs|supplyinr|supplycost|supplyprice|supplyamount)$/.test(name));
  const installation = headings.findIndex((name) => /^(?:installation|installationrs|installationinr|installationcost|installationamount|installationcharges|erection|ic)$/.test(name));
  const total = headings.findIndex((name) => /^(?:total|totalrs|totalinr|totalprice|totalcost|totalamount)$/.test(name));
  const namedEquipment = headings.findIndex((name) => /^(?:description|item|particulars|equipment|equipmenttype|cranetype|craneoption|type)$/.test(name));
  const equipment = namedEquipment >= 0 ? namedEquipment : (bay >= 0 && bay + 1 < span ? bay + 1 : -1);
  return [bay, length, equipment, supply, installation].every((index) => index >= 0)
    ? { bay, length, equipment, supply, installation, total, span, capacity, lift }
    : null;
}

function costingEquipment(raw, capacity) {
  const product = raw.trim().replace(/\s+/g, ' ');
  if (/^(?:sq\.?\s*bar|square\s*bar|runway\s*rail|rail)$/i.test(product)) {
    return { label: 'Runway Rail (' + product + ')', crane: false };
  }
  if (/^(?:dsl\s*)?bus\s*bar$/i.test(product)) return { label: 'DSL Bus Bar', crane: false };
  const isDg = /^(?:dg\s*eot|double\s*girder)/i.test(product);
  const isSg = /^(?:sg\s*eot|single\s*girder)/i.test(product);
  const cap = /^\d+(?:\.\d+)?$/.test(capacity) ? capacity + 'T' : capacity;
  const label = isDg ? 'DGEOT Crane' : isSg ? 'SGEOT Crane' : product;
  return { label: cap ? label + ' (' + cap + ')' : label, crane: isDg || isSg || /\bcrane\b/i.test(product) };
}

export function parseBayCostingSchedule(rows) {
  const headerIndex = rows.findIndex((row) => costingColumns(row));
  if (headerIndex < 0) return null;
  const cols = costingColumns(rows[headerIndex]);
  const sections = new Map();
  const warnings = [];
  let currentBay = '';
  let workbookTotal = null;
  let importedTotal = 0;
  let sourceRows = 0;
  let differenceRows = 0;

  for (const row of rows.slice(headerIndex + 1)) {
    if (costingColumns(row)) continue;
    const value = (i) => String(row[i] ?? '').trim();
    const label = value(cols.equipment);
    const supply = money(row[cols.supply]);
    const installation = money(row[cols.installation]);
    const total = money(row[cols.total]);
    const isFooter = row.some((cell) => /^(?:grand\s*total|total\s*amount|total\s*(?:rs\.?|inr|₹)|project\s*cost)\b/i.test(String(cell ?? '').trim()));
    if (isFooter || /^(?:total|subtotal)\b/i.test(label)) {
      if (isFooter && total != null) workbookTotal = total;
      continue;
    }
    const bay = value(cols.bay);
    if (bay) currentBay = bay;
    if (!label || [supply, installation, total].every((amount) => amount == null || amount === 0)) continue;

    const { label: equipment, crane } = costingEquipment(label, value(cols.capacity));
    const bayName = currentBay || 'Bay / Area 1';
    if (!sections.has(bayName)) sections.set(bayName, { areaName: bayName, rows: [] });
    const section = sections.get(bayName);
    const dims = { span: value(cols.span), liftHeight: value(cols.lift), bayLength: value(cols.length) };
    // The workbook columns are extended amounts. Runway lengths are retained separately.
    const components = supply == null && installation == null
      ? [{ description: equipment, uom: 'LOT', unitPrice: total }]
      : [
        { description: 'Supply of ' + equipment, uom: crane ? 'NOS' : 'LOT', unitPrice: supply },
        { description: 'Installation of ' + equipment, uom: crane ? 'SET' : 'LOT', unitPrice: installation }
      ];
    for (const component of components) {
      if (!component.unitPrice) continue;
      section.rows.push({ ...component, ...dims, qty: 1 });
      importedTotal += component.unitPrice;
    }
    if (total != null && (supply != null || installation != null)
      && Math.abs((supply ?? 0) + (installation ?? 0) - total) > 0.011) differenceRows += 1;
    sourceRows += 1;
  }

  if (differenceRows) warnings.push(differenceRows + ' source row(s) have a total different from Supply plus Installation.');
  if (workbookTotal != null && Math.abs(workbookTotal - importedTotal) > 0.011) {
    const format = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
    warnings.push('Sheet total ' + format.format(workbookTotal) + ' differs from the imported line total ' + format.format(importedTotal) + '.');
  }
  return { sections: [...sections.values()].filter((section) => section.rows.length), sourceRows, warnings };
}
