import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import list from './carlStahlRateList.js';
import { chainHoistPrice, findChainRate, wireRopeHoistPrice, WIRE_ROPE_MARGIN } from './carlStahlRates.js';

const row = { price: 1000, travelV2: 50, mountings: { suspension: 0, power4: 200 }, lifts: { 3: 0, 4: 10, 5: 90, 6: 100 } };

test('adds mounting, travel and the listed lift charge', () => {
  assert.equal(chainHoistPrice(row, 'suspension', 0).rate, 1000);
  assert.equal(chainHoistPrice(row, 'power4', 6, { travelV2: true }).rate, 1350);
  assert.equal(chainHoistPrice(row, 'suspension', 4.5).rate, 1090); // next listed lift
  const price = chainHoistPrice(row, 'power4', 5);
  assert.equal(Math.round(price.baseRate + 2 * price.perMtr), price.rate); // as the working sheet adds it up
});

test('gives no rate for what Carl Stahl does not list', () => {
  assert.equal(chainHoistPrice(row, 'manual', 3), null);
  assert.equal(chainHoistPrice(row, 'suspension', 7).rate, null);
  assert.equal(findChainRate('ES 9', 1000), null);
  assert.equal(wireRopeHoistPrice(1000, 60), null);
});

test('finds rates by series name or full model number', () => {
  assert.equal(findChainRate('ES4e-1-100-C', 1000).model, 'ES 4e');
  assert.equal(findChainRate('ES 4', 2000).kg, 2000);
  assert.equal(findChainRate('CA3216F-1-100-C', 1000).model, 'CA 3216 F');
});

// The Hub's price list stays on the office PC, so this check is skipped elsewhere.
const catalog = new URL('../../../../malgudi-hub/backend/data/price_catalog.json', import.meta.url);
test('ERP rates equal the Hub price list', { skip: !fs.existsSync(catalog) }, () => {
  const hoists = JSON.parse(fs.readFileSync(catalog, 'utf8')).items.filter((item) => item.kind === 'hoist');
  const labels = {
    suspension: /^(eye|double hole).*2 way/i, hook: /^hook/i, manual: /^manual/i, power4: /^power.*4 way/i, power6: /^power.*6 way/i,
    lcsSingle2: /^lcs - single.*2 way/i, lcsSingle4: /^lcs - single.*4 way/i, lcsSingle6: /^lcs - single.*6 way/i,
    lcsDouble2: /^lcs - double.*2 way/i, lcsDouble4: /^lcs - double.*4 way/i, lcsDouble6: /^lcs - double.*6 way/i
  };
  const find = (entry) => hoists.find((item) => item.code === entry.model && parseInt(item.name, 10) === entry.kg);
  const add = (item, option, pattern) => item.options.find(([name]) => name === option)[1].find(([label]) => pattern.test(label))[1];
  for (const entry of list.chain) {
    const item = find(entry);
    for (const [key, addOn] of Object.entries(entry.mountings)) assert.equal(addOn, add(item, 'Type of Mounting', labels[key]), `${entry.model} ${key}`);
    for (const lift of Object.keys(entry.lifts)) {
      assert.equal(chainHoistPrice(entry, 'suspension', Number(lift)).rate, Math.round(item.price + add(item, 'Height of Lift', new RegExp(`^${lift}\\s*m`))), `${entry.model} ${lift} m`);
    }
  }
  for (const entry of list.wireRope) {
    const item = find(entry);
    for (const lift of Object.keys(entry.lifts)) {
      assert.equal(wireRopeHoistPrice(entry.kg, Number(lift)).rate, Math.round((item.price + add(item, 'Height of Lift', new RegExp(`^${lift}\\s*m`))) * WIRE_ROPE_MARGIN));
    }
  }
});
