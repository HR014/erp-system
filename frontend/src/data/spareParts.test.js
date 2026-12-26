import test from "node:test";
import assert from "node:assert/strict";
import { addSpareLines, buildSpareLine, findConflict, linesFromHub, prepareCatalog, searchCatalog, sellingRate } from "./spareParts.js";

// Fictional parts and prices
const [coil, chain, hoist] = prepareCatalog([
  { id: "SP1", kind: "spare", code: "DEMO 10 - BRK 001", name: "Brake Coil - Large", models: ["DEMO 10"], info: "", hsn: "84311090", price: 1000, options: [["Motor Make", [["B", 500], ["A", 0], ["C", -200]]]] },
  { id: "SP2", kind: "spare", code: "DEMO 10 - CHN 002", name: "Load Chain", models: ["D1", "D2", "D3", "D4", "D5"], info: "", hsn: "", price: 99.5, options: [] },
  { id: "H1", kind: "hoist", code: "DEMO 10", name: "1000Kg Electric Chain Hoist - Single Fall", models: ["DEMO 10"], info: "1000Kg", hsn: "84251910", price: 0, options: [["Mounting", [["Hook", 0]]], ["Travel", [["None", 0], ["Motorised", 7000]]]], blocked: [["Mounting", "Hook", "Travel", "Motorised"]] },
]);
const items = [coil, chain, hoist];

test("finds parts by name, number with or without spaces, and model", () => {
  assert.deepEqual(searchCatalog(items, { text: "coil brake" }), [coil]);
  assert.deepEqual(searchCatalog(items, { text: "chn002" }), [chain]);
  assert.deepEqual(searchCatalog(items, { model: "D5" }), [chain]);
  assert.deepEqual(searchCatalog(items, { kind: "hoist" }), [hoist]);
});

test("adds the choice, then the margin", () => {
  assert.equal(sellingRate(coil, [0]), 1500);
  assert.equal(sellingRate(coil, [2], 10), 880);
  assert.equal(sellingRate(hoist, [0, 1], 10), 0); // no website price: never quote only the option
});

test("the line names the part, model, choice and HSN", () => {
  const line = buildSpareLine(coil, { quantity: 2 });
  assert.equal(line.itemName, "Brake Coil, Large");
  assert.equal(line.description, "Part No. DEMO 10 - BRK 001 | For DEMO 10 | Motor Make: A | HSN 84311090");
  assert.deepEqual([line.quantity, line.unitPrice], [2, 1000]);
  assert.match(buildSpareLine(chain).description, /For D1, D2, D3, D4 and 1 more/);
  assert.match(buildSpareLine(chain, { model: "D5" }).description, /For D5$/);
});

test("a quoted hoist is not taken for a saved hoist rate", () => {
  assert.doesNotMatch(buildSpareLine(hoist).itemName, /Chain Hoist\s*[-–]/);
});

test("adding keeps service charges and joins equal parts", () => {
  const labour = { itemName: "Service charges", description: "", quantity: 1, unit: "JOB", unitPrice: 0 };
  const line = buildSpareLine(coil);
  const once = addSpareLines([labour], [line]);
  assert.equal(once.length, 2);
  assert.equal(addSpareLines(once, [line])[1].quantity, 2);
  assert.equal(addSpareLines(once, [buildSpareLine(coil, { marginPct: 5 })]).length, 3);
  assert.deepEqual(addSpareLines([labour], [line], true), [line]);
});

test("parts chosen in the Hub arrive, unknown or impossible ones are reported", () => {
  assert.match(findConflict(hoist, [0, 1]), /not available/);
  const { lines, missing } = linesFromHub("SP1*3*0,SP2*1*,H1*1*0.1,NOPE*1*,SP1*1*9", items);
  assert.deepEqual(lines.map((l) => [l.quantity, l.unitPrice]), [[3, 1500], [1, 100]]);
  assert.deepEqual(missing, ["H1", "NOPE", "SP1"]);
  assert.equal(linesFromHub("SP1*1*1", items, 20).lines[0].unitPrice, 1200);
});
