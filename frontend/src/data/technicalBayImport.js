export function parseTechnicalBayMatrix(rawRows) {
  const rows = rawRows.map((row) => row.map((cell) => String(cell ?? '').trim()));
  const isBay = (value) => /^(?:bay|area)\s*[-:#]?\s*\d+\b/i.test(value);
  const isParameter = (value) => /^(?:description|parameter|particulars|specification)$/i.test(value);
  const headerIndex = rows.findIndex((row) => row.filter(isBay).length >= 2
    && row.slice(0, row.findIndex(isBay)).some(isParameter));
  if (headerIndex < 0) return [];

  const header = rows[headerIndex];
  const firstBay = header.findIndex(isBay);
  const parameterColumn = header.slice(0, firstBay).findLastIndex(isParameter);
  const bays = header.flatMap((title, column) => isBay(title) ? [{ title, column, specs: [] }] : []);
  const groupColumn = parameterColumn > 0 ? parameterColumn - 1 : -1;
  let group = '';
  for (const row of rows.slice(headerIndex + 1)) {
    const key = row[parameterColumn];
    const groupName = row[groupColumn];
    if (groupName && !/^(?:parameter|sr\.?\s*no\.?|\d+)$/i.test(groupName)) group = groupName;
    if (!key || !bays.some(({ column }) => row[column])) continue;
    for (const bay of bays) {
      bay.specs.push({ key, value: row[bay.column] || '', ...(group ? { group } : {}) });
    }
  }
  return bays.filter((bay) => bay.specs.length).map(({ title, specs }) => ({ title, specs }));
}

export function mergeTechnicalBayValues(values) {
  const runs = [];
  for (const value of values) {
    const text = String(value ?? '').replace(/\s+/g, ' ').trim();
    const previous = runs.at(-1);
    if (text && previous?.value === text) previous.colSpan += 1;
    else runs.push({ value: text, colSpan: 1 });
  }
  return runs;
}
