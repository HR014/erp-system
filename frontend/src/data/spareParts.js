// Carl Stahl spare parts and hoists for quotations. The price list comes from the BI Hub after sign-in;
// never copy prices into this project.

const squash = (text) => String(text ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Adds the text each item is searched by. */
export function prepareCatalog(items) {
  return items.map((item) => ({
    ...item,
    search: squash([item.id, item.code, item.name, item.models.join(" "), item.info].join(" ")),
  }));
}

export function searchCatalog(items, { kind = "spare", model = "", text = "" }) {
  const words = text.trim().split(/\s+/).map(squash).filter(Boolean);
  return items.filter(
    (item) =>
      item.kind === kind &&
      (!model || item.models.includes(model)) &&
      words.every((word) => item.search.includes(word)),
  );
}

export function catalogModels(items, kind) {
  return [...new Set(items.filter((item) => item.kind === kind).flatMap((item) => item.models))].sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true }),
  );
}

/** The first choice of each option that does not change the base price. */
export function defaultPicks(item) {
  return item.options.map(([, values]) => Math.max(0, values.findIndex(([, add]) => add === 0)));
}

/** The first pair of choices the maker does not offer together, or null. */
export function findConflict(item, picks) {
  const chosen = Object.fromEntries(item.options.map(([name, values], i) => [name, values[picks[i]]?.[0]]));
  const hit = (item.blocked || []).find(([a, av, b, bv]) => chosen[a] === av && chosen[b] === bv);
  return hit ? `${hit[0]} "${hit[1]}" is not available with ${hit[2]} "${hit[3]}".` : null;
}

export function sellingRate(item, picks, marginPct = 0) {
  if (!item.price) return 0; // Price on request: enter the rate by hand
  const list = item.options.reduce((sum, [, values], i) => sum + (values[picks[i]]?.[1] || 0), item.price);
  return Math.round(list * (1 + (Number(marginPct) || 0) / 100));
}

export function buildSpareLine(item, { picks = defaultPicks(item), quantity = 1, marginPct = 0, model = "" } = {}) {
  const shown = model ? [model] : item.models.slice(0, 4);
  const more = model ? 0 : item.models.length - shown.length;
  return {
    // " - " is replaced because the ERP reads "Chain Hoist - X" as a saved hoist rate.
    itemName: item.name.replace(/\s+-\s+/g, ", "),
    description: [
      item.code && item.kind === "spare" ? `Part No. ${item.code}` : "",
      item.kind === "spare" ? `For ${shown.join(", ")}${more > 0 ? ` and ${more} more` : ""}` : item.info,
      ...item.options.map(([name, values], i) => `${name}: ${values[picks[i]][0]}`).filter((text) => !/: None$/.test(text)),
      item.hsn ? `HSN ${item.hsn}` : "",
    ].filter(Boolean).join(" | "),
    quantity: Math.max(1, Math.round(Number(quantity) || 1)),
    unit: "NOS",
    unitPrice: sellingRate(item, picks, marginPct),
    customValues: {},
  };
}

/**
 * Adds spare lines below the existing ones. The same part at the same rate only raises the quantity.
 * With dropEmpty, starter lines without a price are removed (a spares-only offer has no service charge).
 */
export function addSpareLines(rows, lines, dropEmpty = false) {
  const next = dropEmpty ? rows.filter((row) => Number(row.unitPrice) > 0) : [...rows];
  for (const line of lines) {
    const at = next.findIndex(
      (row) => row.itemName === line.itemName && row.description === line.description && row.unitPrice === line.unitPrice,
    );
    if (at >= 0) next[at] = { ...next[at], quantity: Number(next[at].quantity || 0) + line.quantity };
    else next.push(line);
  }
  return next;
}

/** Reads the parts chosen in the BI Hub: "SP0001*2*,SP0018*1*3" is item*quantity*choices. */
export function linesFromHub(param, items, marginPct = 0) {
  const missing = [];
  const lines = [];
  for (const entry of String(param || "").split(",").filter(Boolean)) {
    const [id, quantity, choices = ""] = entry.split("*");
    const item = items.find((candidate) => candidate.id === id);
    const picks = choices ? choices.split(".").map(Number) : [];
    const valid = item && picks.length === item.options.length && item.options.every(([, values], i) => values[picks[i]]) && !findConflict(item, picks);
    if (valid) lines.push(buildSpareLine(item, { picks, quantity, marginPct }));
    else missing.push(id);
  }
  return { lines, missing };
}
