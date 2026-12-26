import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { craftsmanVariants } from './craftsmanVariants.js';
import { readQuotationRfq } from './quotationRfq.js';
import { buildJibSheet, readJibSheet, refillJibSheet, missingJibChoices, dropGaDetails } from './jibSheet.js';

const catalog = craftsmanVariants(JSON.parse(fs.readFileSync(new URL('./craftsmanChainSpecs.json', import.meta.url))));
const sheet = (inputs) => buildJibSheet(inputs, catalog);
const get = (rows, key) => rows.find((row) => row.key === key)?.value;
const base = { cap: 1, span: 5, hol: 3, qty: 2, hoistMake: 'Carlstahl', mount: 'Pillar Mounted Jib Crane', angle: '360°', rotation: 'Motorized', crossTravel: 'Power Trolley', control: 'Pendant', location: 'Indoor' };

test('fills the whole sheet from an RFQ', () => {
  const rows = sheet(base);
  assert.equal(get(rows, 'Type of Crane'), 'Pillar Mounted Jib Crane');
  assert.equal(get(rows, 'Rotation Angle'), '360 degrees');
  assert.equal(get(rows, 'Hoist Cross Travel'), 'Motorized');
  assert.equal(get(rows, 'Column'), 'Round Pipe');
  assert.equal(get(rows, 'Model No.'), 'ES4e-1-100-C');
  assert.equal(get(rows, 'Lifting Speed'), '6/1.5 m/min');
  assert.equal(get(rows, 'Travel Speed'), '25/6 m/min');
  assert.equal(get(rows, 'Rotation Motor Power'), '0.75 kW');
  assert.equal(rows.some((row) => !row.value), false);
  assert.equal(new Set(rows.map((row) => row.key)).size, rows.length);
});

test('never picks a hoist below the crane capacity', () => {
  for (const hoistMake of ['Carlstahl', 'Malgudi'])
    for (const cap of [0.25, 0.3, 0.5, 1, 1.5, 2, 2.5, 3, 3.2, 4, 5]) {
      const rows = sheet({ ...base, cap, hoistMake });
      assert.ok(parseFloat(get(rows, 'Load Capacity')) >= cap * 1000, `${hoistMake} ${cap}`);
    }
  assert.equal(get(sheet({ ...base, cap: 5 }), 'Model No.'), 'CLH 05');
});

test('leaves out what does not apply and does not guess', () => {
  const manual = sheet({ ...base, rotation: 'Manual', crossTravel: 'Manual Push/Pull' });
  assert.equal(manual.some((row) => /Rotation Motor|Travel Motor/.test(row.key)), false);
  assert.equal(sheet({ ...base, hoistMake: 'Other / Customer Specified' }).some((row) => row.group === 'Hoist'), false);
  assert.equal(sheet({ ...base, hoistMake: 'Quote Both (Malgudi & Carl Stahl Craftsman)' }).some((row) => row.group === 'Hoist'), false);
  assert.deepEqual(missingJibChoices(sheet({ cap: 1, span: 5, hol: 3 })), ['rotation', 'cross travel', 'hoist make']);
  assert.match(get(sheet({ ...base, hol: 5 }), 'Hoist Weight'), /with 3 m lift/);
});

test('changing a value refills the sheet and keeps typed values and rows', () => {
  const before = sheet(base);
  const edited = before
    .filter((row) => row.key !== 'MPCB Box')
    .map((row) => (row.key === 'Column' ? { ...row, value: 'Square Column' } : row));
  edited.push({ key: 'Our Note', value: 'Keep me' });
  const after = refillJibSheet(edited, before, sheet({ ...base, ...readJibSheet(before), cap: 2, rotation: 'Manual' }));
  assert.equal(get(after, 'Model No.'), 'ES4-2-200-C');
  assert.equal(get(after, 'Column'), 'Square Column');
  assert.equal(get(after, 'Our Note'), 'Keep me');
  assert.equal(get(after, 'MPCB Box'), undefined);
  assert.equal(get(after, 'Rotation Motor Power'), undefined);
});

test('reading a sheet back gives the same sheet', () => {
  for (const extra of [{}, { control: 'Radio Remote' }, { mount: 'Wall Mounted Jib Crane', location: 'Outdoor' }]) {
    const rows = sheet({ ...base, ...extra });
    assert.deepEqual(sheet({ ...base, ...readJibSheet(rows) }), rows);
  }
});

test('sizes for the GA drawing stay out of the sheet', () => {
  assert.equal(/base plate|anchor|foundation|\bOD\b|\bthk\b/i.test(JSON.stringify(sheet(base))), false);
  const old = [{ key: 'Column', value: 'Round – Pipe 219.1 OD x 8 thk', group: 'Jib Crane Structure' }, { key: 'Base Plate', value: '500 x 500 x 25 thk', group: 'Jib Crane Structure' }];
  const filled = refillJibSheet(dropGaDetails(old), [], sheet(base));
  assert.equal(get(filled, 'Column'), 'Round Pipe');
  assert.equal(get(filled, 'Base Plate'), undefined);
});

test('a hoist in customer scope is not described as ours', () => {
  const rfq = (hoist) => readQuotationRfq({ rfqDetails: { equipType: 'jib', jib: { swl: '1 Ton', hoistMake: 'Malgudi Make', scope: { hoist } } } }).inputs;
  assert.equal(rfq('Vendor Scope').hoistMake, 'Malgudi');
  const rows = sheet({ ...base, hoistMake: rfq('Customer Scope').hoistMake });
  assert.equal(get(rows, 'Hoist Make'), 'Customer Scope');
  assert.equal(rows.some((row) => row.group === 'Hoist'), false);
});
