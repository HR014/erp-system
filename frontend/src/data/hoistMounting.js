// Carries a mounting chosen in the costing sheet over to the hoist technical sheet.

const valueOf = (specs, pattern) => String((specs || []).find(({ key }) => pattern.test(key))?.value || "").trim();
const MODEL = /^model/i;
const MOUNTING = /^(mounting|trolley)/i;
// Rows that only belong to some mountings of the same hoist
const TRAVEL_ROWS = ["Travel Speed", "Cross Travel Speed", "Cross Travel Motor"];

/** "ES 4e" and "ES4e-1-100-C" are both "es4e". */
export const hoistSeries = (specs) => valueOf(specs, MODEL).split("-")[0].replace(/\s+/g, "").toLowerCase();

/**
 * The sheet rows with the mounting of the chosen option. Everything else typed in the sheet stays.
 * siblings are the options of the same hoist with other mountings.
 */
export function withHoistMounting(specs, option, siblings = []) {
  const mounting = valueOf(option?.specs, MOUNTING);
  if (!mounting || !valueOf(specs, MODEL)) return specs;
  const at = specs.findIndex(({ key }) => MOUNTING.test(key));
  const rows = at >= 0
    ? specs.map((row, i) => (i === at ? { ...row, value: mounting } : row))
    : specs.flatMap((row) => (MODEL.test(row.key) ? [row, { key: "Mounting", value: mounting }] : [row]));
  if (valueOf(specs, MODEL).toLowerCase() !== valueOf(option.specs, MODEL).toLowerCase()) return rows;

  return TRAVEL_ROWS.reduce((list, key) => {
    const read = (entry) => entry.specs.find((row) => row.key === key)?.value;
    const listed = siblings.map(read).filter(Boolean);
    const current = list.find((row) => row.key === key);
    if (!listed.length || (current?.value && !listed.includes(current.value))) return list;
    const next = read(option);
    if (!next) return list.filter((row) => row !== current);
    if (current) return list.map((row) => (row === current ? { ...row, value: next } : row));
    return [...list, { key, value: next }];
  }, rows);
}
