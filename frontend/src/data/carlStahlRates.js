// Carl Stahl hoist rates from "Carl Stahl Price Lists/Carl-Stahl-Hoist-Price-List.xlsx".
// Carl Stahl does not price every metre equally, so the lift charge is looked up, not multiplied.
import list from './carlStahlRateList.js';

const squash = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Wire rope rates have always included 5% over the list price. The Markup % box comes on top.
export const WIRE_ROPE_MARGIN = 1.05;

/** The smallest listed lift that covers the required one, or null above the longest lift. */
function listedLift(lifts, lift) {
  return Object.keys(lifts).map(Number).sort((a, b) => a - b).find((size) => size >= lift) ?? null;
}

/** Accepts a series name ("ES 4e") or a full model number ("ES4e-1-100-C"). */
export function findChainRate(model, kg) {
  const name = squash(String(model || '').split('-')[0]);
  return list.chain.find((row) => row.kg === kg && squash(row.model) === name) || null;
}

/** Price of a chain hoist, null when the mounting is not offered; rate is null above the longest lift. */
export function chainHoistPrice(row, mounting, lift, { travelV2 = false } = {}) {
  const addOn = row?.mountings[mounting];
  if (addOn == null) return null;
  const meters = lift > 0 ? lift : 3;
  const baseRate = row.price + addOn + (travelV2 ? row.travelV2 : 0);
  const listed = listedLift(row.lifts, meters);
  if (listed == null) return { rate: null, baseLift: 3, baseRate: null, perMtr: 0 };
  const extra = row.lifts[listed];
  return {
    rate: Math.round(baseRate + extra),
    baseLift: 3,
    baseRate,
    perMtr: meters > 3 ? extra / (meters - 3) : 0 // average per metre up to this lift
  };
}

/** Price of a CLH monorail hoist including the 5% margin, or null when not listed. */
export function wireRopeHoistPrice(kg, lift) {
  const row = list.wireRope.find((entry) => entry.kg === kg);
  const listed = row ? listedLift(row.lifts, lift > 0 ? lift : 6) : null;
  return listed == null ? null : { lift: listed, rate: Math.round((row.price + row.lifts[listed]) * WIRE_ROPE_MARGIN) };
}
