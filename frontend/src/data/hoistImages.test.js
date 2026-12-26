import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { catalogHoistImage, hoistReferenceImage, nextHoistImage } from "./hoistImages.js";

const sheet = (model, capacity, mounting = "", make = "Carl Stahl Craftsman") => [
  { key: "Make", value: make },
  { key: "Model No.", value: model },
  { key: "Load Capacity (SWL)", value: capacity },
  { key: "Mounting", value: mounting },
];
const photo = (...args) => hoistReferenceImage(sheet(...args)).replace("/hoists/", "").replace(".jpg", "");

test("chain hoist photos follow the model, falls and mounting", () => {
  assert.equal(photo("ES 2X", "250 kg", "LCS Single Hole (4-Way Pendant)"), "es2-lcs-single");
  assert.equal(photo("ES3i-1-050-I", "500 kg", "Electric / Power trolley (VFD)"), "es3i-power");
  assert.equal(photo("ES 4", "1000 kg", "Manual / Geared trolley (2-Way Pendant)"), "es4-1fall-manual");
  assert.equal(photo("ES4-2-200-C", "2000 kg", "Hook / Trolley (Contactor)"), "es4-2fall-suspension");
  assert.equal(photo("ES4ei-1-100-I", "1000 kg", "Hook mounted"), "es4e-suspension");
  assert.equal(photo("CA3216F-1-100-C", "1000 kg"), "ca3216-suspension");
  assert.equal(photo("CA 2010 T", "2000 kg"), "twin-2fall");
});

test("models without trolley photos show a look-alike with the chosen mounting", () => {
  assert.equal(photo("ES 4e", "1000 kg", "Electric / Power trolley (4-Way Pendant)"), "es3i-power");
  assert.equal(photo("ES4ei-1-100-I", "1000 kg", "Manual / Geared trolley"), "es3i-manual");
  assert.equal(photo("ES 4e", "1000 kg", "LCS Double Hole (2-Way Pendant)"), "es3i-lcs-double");
  assert.equal(photo("CA 2010", "2000 kg", "Power trolley"), "ca2010-power");
  assert.equal(photo("CA 2010", "2000 kg", "Hook mounted"), "ca2010-2fall-suspension");
});

test("wire rope hoist photos follow the capacity", () => {
  assert.equal(photo("CLH 02", "2000 Kg (2 MT)"), "clh-2000");
  assert.equal(photo("CLH 07", "7.5 T"), "clh-7500");
  assert.equal(photo("CLHD 16", "25000 kg"), "clhd-16000");
  assert.equal(photo("CLHD 16/5", "16T"), "dual-16-5");
  assert.equal(photo("CR 32-Z", "80000 kg"), "cr32z-80000");
  assert.equal(photo("CLH 07", "4 T"), "");
});

test("price list photos follow the chosen mounting", () => {
  const item = (code, name) => ({ kind: "hoist", code, name, photo: "web.jpg", options: [["Height of Lift", [["3m", 0]]], ["Type of Mounting", [
    ["Double Hole Suspension with 2 way Pendent", 0], ["LCS - Single Hole Suspension with 4 way Pendent", 0], ["LCS - Double Hole Suspension with 2 way Pendent", 0],
    ["Manual Trolley with 2 way Pendent", 0], ["Power Trolley with 6 way Pendent", 0], ["Hook Suspension with 2 way Pendent", 0]]]] });
  const photos = (entry) => [0, 1, 2, 3, 4, 5].map((pick) => catalogHoistImage(entry, [0, pick]).replace("/hoists/", ""));
  assert.deepEqual(photos(item("ES 3", "500Kg Electric Chain Hoist")),
    ["es3-suspension.jpg", "es3-lcs-single.jpg", "es3-lcs-double.jpg", "es3-manual.jpg", "es3-power.jpg", "es3-hook.jpg"]);
  assert.equal(photos(item("CA 2010 T", "2x500kg Twin Hook"))[0], "twin-1fall.jpg");
  assert.equal(photos(item("UNKNOWN", "500Kg"))[0], "web.jpg");
});

test("other makes never show a Carl Stahl photo", () => {
  assert.equal(photo("TCH-10-2-4-48", "1000 kg", "Hook mounted", "Malgudi Make"), "");
  assert.equal(photo("CLH 05", "5 T", "", "Malgudi"), "");
  assert.equal(hoistReferenceImage(undefined), "");
});

test("every photo file exists", () => {
  for (const kg of [250, 500, 1000, 1600, 2000, 2500, 3000, 3200, 5000, 7500, 10000, 15000, 16000, 20000, 25000, 30000, 32000, 37500, 40000, 50000, 62000, 63000, 80000]) {
    for (const model of ["ES 2x", "ES 3", "ES 3i", "ES 4", "ES 4e", "ES 5", "ES 6x", "CA 2010", "CA 3216", "CA 2010 T", "CLH 01", "CLHD 10", "CLHD 10/5", "CLHD 16/5", "CLHD 16/7.5", "CR 32/10", "CR 16", "CR 20", "CR 32", "CR 20-Z", "CR 32-Z", "CRU-A 01", "CRU-S 01"]) {
      for (const mounting of ["", "Hook mounted", "LCS Single Hole", "LCS Double Hole", "Manual trolley", "Power trolley"]) {
        const src = hoistReferenceImage(sheet(model, `${kg} kg`, mounting));
        if (src) assert.ok(fs.existsSync(new URL(`../../public${src}`, import.meta.url)), src);
      }
    }
  }
});

test("photos follow the model but respect the user's choice", () => {
  const match = "/hoists/es3-hook.jpg";
  assert.equal(nextHoistImage({ image: "", match }), match);
  assert.equal(nextHoistImage({ image: "/hoists/es2-hook.jpg", match }), match);
  assert.equal(nextHoistImage({ image: "/hoists/es2-hook.jpg", match: "" }), "");
  assert.equal(nextHoistImage({ image: "", match, removed: true }), "");
  assert.equal(nextHoistImage({ image: "data:image/jpeg;base64,x", match }), "data:image/jpeg;base64,x");
});
