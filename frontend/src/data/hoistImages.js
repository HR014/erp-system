// Reference photo for each Carl Stahl hoist, chosen from its technical sheet rows.
// The photos are in public/hoists. Makes without photos (TEJ, Loadmate, Unison) return "".

const FOLDER = "/hoists/";

// Chain hoists: capacity limit in kg, photo set, and the mountings that have their own photo.
// Then, where Carl Stahl has no photo, a look-alike set and the mountings to show from it.
const CHAIN = {
  ES2: [[Infinity, "es2", "hook lcs-single lcs-double manual power"]],
  ES3: [[Infinity, "es3", "hook lcs-single lcs-double manual power"]],
  ES3I: [[Infinity, "es3i", "hook lcs-double manual power"]],
  ES4E: [[Infinity, "es4e", "", "es3i", "lcs-double manual power"]],
  ES4: [[1000, "es4-1fall", "lcs-double manual power"], [Infinity, "es4-2fall", "lcs-double manual power"]],
  ES5: [[2500, "es5-1fall", "lcs-double manual power"], [Infinity, "es5-2fall", "manual power"]],
  ES6: [[2500, "es6x-1fall", "power"], [Infinity, "es6x-2fall", "power"]],
  CA2010: [[1000, "ca2010", "manual power"], [Infinity, "ca2010-2fall", "", "ca2010", "manual power"]],
  CA3216: [[2000, "ca3216", "manual power"], [Infinity, "ca3216-2fall", "power"]],
};

// Wire rope hoists with one photo per capacity.
const WIRE = {
  CLH: [500, 1000, 1600, 2000, 3000, 5000, 7500, 10000, 15000],
  CLHD: [5000, 7500, 10000, 15000, 16000],
  CR16: [10000, 20000],
  CR20: [30000, 32000],
  CR32: [32000, 37500, 40000, 50000, 62000],
  CR20Z: [50000],
  CR32Z: [63000, 80000],
};

function capacityKg(text) {
  const clean = String(text || "").replace(/,/g, "");
  const twin = clean.match(/(\d+)\s*x\s*(\d+)\s*kg/i); // "2x500kg"
  if (twin) return twin[1] * twin[2];
  const match = clean.match(/(\d+(?:\.\d+)?)\s*(kgs?|t|mt|tons?|tonnes?)?/i);
  if (!match) return 0;
  const value = Number(match[1]);
  const inKg = match[2] ? /^kg/i.test(match[2]) : value >= 50;
  return Math.round(inKg ? value : value * 1000);
}

function mountingOf(text) {
  if (/hook\s*\/\s*trolley/i.test(text)) return ""; // The sheet covers both, so show the plain hoist
  if (/lcs/i.test(text)) return /single/i.test(text) ? "lcs-single" : "lcs-double";
  if (/single hole|double hole|eye/i.test(text)) return ""; // Plain suspension
  if (/power|electric|motor/i.test(text)) return "power";
  if (/manual|geared|push/i.test(text)) return "manual";
  return /hook/i.test(text) ? "hook" : "";
}

/** Photo address for a hoist technical sheet, or "" when there is no matching photo. */
export function hoistReferenceImage(specs = []) {
  const value = (pattern) => String((specs || []).find((row) => pattern.test(String(row?.key || "").trim()))?.value ?? "").trim();
  const make = value(/^(hoist )?make$/i);
  if (make && !/carl/i.test(make)) return "";
  const model = value(/^(hoist )?model( no\.?)?$/i).toUpperCase().replace(/\s+/g, "");
  const kg = capacityKg(value(/^(load capacity|capacity|swl)/i));

  const chain = model.match(/^(ES[2-6]|CA2010|CA3216)([A-Z]*)/);
  if (chain) {
    const [, series, suffix] = chain;
    if (series.startsWith("CA") && suffix === "T") return `${FOLDER}twin-${kg > 1600 ? 2 : 1}fall.jpg`;
    const name = series === "ES4" && suffix.startsWith("E") ? "ES4E" : series === "ES3" && suffix === "I" ? "ES3I" : series;
    const [, photo, own, similar, borrowed = ""] = CHAIN[name].find(([limit]) => kg <= limit);
    const mounting = mountingOf(value(/^(mounting|trolley)/i));
    const has = (list) => mounting && list.split(" ").includes(mounting);
    if (has(own)) return `${FOLDER}${photo}-${mounting}.jpg`;
    return `${FOLDER}${has(borrowed) ? `${similar}-${mounting}` : `${photo}-suspension`}.jpg`;
  }

  const dual = model.match(/^(?:CLHD|CR)(10|16|20|32)\/(5|7\.5|10)$/);
  if (dual) {
    const known = ["10-5", "16-5", "16-7.5"].find((pair) => pair === `${dual[1]}-${dual[2]}` && kg <= 16000);
    return `${FOLDER}dual-${known || "16-10"}.jpg`;
  }
  const trolley = model.match(/^CRU-?([AS])/);
  if (trolley) return `${FOLDER}cru-${trolley[1].toLowerCase()}.jpg`;

  const wire = model.match(/^(CLHD|CLH|CR(?:16|20|32))-?(Z?)/);
  if (!wire) return "";
  const family = wire[1] + wire[2];
  // One photo covers CLHD 16 from 16 t to 25 t.
  const size = family === "CLHD" && kg > 16000 && kg <= 25000 ? 16000 : kg;
  return WIRE[family]?.includes(size) ? `${FOLDER}${family.toLowerCase()}-${size}.jpg` : "";
}

/** Photo of a price list hoist for the chosen mounting, or its website photo. */
export function catalogHoistImage(item, picks = []) {
  const at = item.options.findIndex(([name]) => name === "Type of Mounting");
  return (item.kind === "hoist" && hoistReferenceImage([
    { key: "Model No.", value: item.code },
    { key: "Capacity", value: item.name },
    { key: "Mounting", value: at < 0 ? "" : item.options[at][1][picks[at]]?.[0] },
  ])) || item.photo;
}

export const isHoistReferenceImage = (src) => String(src || "").startsWith(FOLDER);

/**
 * Which image a hoist sheet should show after its model or image changed.
 * Photos follow the model; uploaded images and removed photos stay as they are.
 */
export function nextHoistImage({ image, match, removed }) {
  if (isHoistReferenceImage(image)) return match;
  return !image && match && !removed ? match : image;
}
