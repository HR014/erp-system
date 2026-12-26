import test from "node:test";
import assert from "node:assert/strict";
import { hoistReferenceImage } from "./hoistImages.js";
import { hoistSeries, withHoistMounting } from "./hoistMounting.js";

const rows = (values) => Object.entries(values).map(([key, value]) => ({ key, value }));
const option = (model, mounting, extra = {}) => ({ specs: rows({ "Model No.": model, Mounting: mounting, ...extra }) });

test("the sheet photo follows the mounting chosen in the costing sheet", () => {
  let specs = rows({ Make: "Carl Stahl Craftsman", "Model No.": "ES 4", "Load Capacity (SWL)": "1000 kg", Mounting: "Hook mounted (2-Way Pendant)", Paint: "My own colour" });
  const photo = (mounting) => {
    specs = withHoistMounting(specs, option("ES 4", mounting));
    return hoistReferenceImage(specs);
  };
  assert.equal(photo("Manual / Geared trolley (2-Way Pendant)"), "/hoists/es4-1fall-manual.jpg");
  assert.equal(photo("Electric / Power trolley (4-Way Pendant)"), "/hoists/es4-1fall-power.jpg");
  assert.equal(photo("LCS Double Hole (4-Way Pendant)"), "/hoists/es4-1fall-lcs-double.jpg");
  assert.equal(photo("Hook mounted (2-Way Pendant)"), "/hoists/es4-1fall-suspension.jpg");
  assert.equal(specs.find((row) => row.key === "Paint").value, "My own colour");
  assert.equal(specs.length, 5);
});

test("travel rows come and go with the trolley, typed values stay", () => {
  const hook = option("TCH-10", "Hook mounted");
  const electric = option("TCH-10", "Electric trolley", { "Travel Speed": "18 m/min" });
  const withTrolley = withHoistMounting(hook.specs, electric, [hook, electric]);
  assert.equal(withTrolley.at(-1).value, "18 m/min");
  assert.deepEqual(withHoistMounting(withTrolley, hook, [hook, electric]), hook.specs);
  const typed = withTrolley.map((row) => (row.key === "Travel Speed" ? { ...row, value: "12 m/min" } : row));
  assert.equal(withHoistMounting(typed, hook, [hook, electric]).at(-1).value, "12 m/min");
});

test("a sheet without a model is left alone, a missing mounting row is added", () => {
  const empty = rows({ "Model No.": "", Mounting: "" });
  assert.equal(withHoistMounting(empty, option("ES 4", "Hook mounted")), empty);
  assert.deepEqual(withHoistMounting(rows({ "Model No.": "ES4-1-100-C", Paint: "Red" }), option("ES 4", "Hook mounted")).map((row) => row.key), ["Model No.", "Mounting", "Paint"]);
});

test("short and full model numbers belong to one series", () => {
  assert.equal(hoistSeries(rows({ "Model No.": "ES4e-1-100-C" })), hoistSeries(rows({ "Model No.": "ES 4e" })));
});
