import test from 'node:test';
import assert from 'node:assert/strict';
import { findLinkedLead, isRowOf, mergedInputs, mergedRef, rfqDifferences } from './mergedRfq.js';

const sheet = {
  title: 'Single Girder EOT (SGEOT) - 5T (LEAD-3056)', qty: 1,
  specs: [
    { key: 'Capacity', value: '5 MT' }, { key: 'Span', value: '23.6 Mtr' },
    { key: 'Height of Lift', value: '6 Mtr' }, { key: 'Bay Length', value: '88 Mtr' },
    { key: 'Hoist Make', value: 'Carl Stahl Craftsman Make' }
  ]
};

test('reads a merged RFQ saved before the switch existed', () => {
  assert.equal(mergedRef(sheet), 'LEAD-3056');
  assert.deepEqual(mergedInputs(sheet), {
    type: 'Single Girder EOT (SGEOT)', cap: 5, span: 23.6, hol: 6, bay: 88, qty: 1, hoistMake: 'Carlstahl'
  });
});

test('a hoist technical sheet is not an RFQ', () => {
  assert.equal(mergedRef({ title: 'Double Girder Crab Hoist - CLHD 10' }), '');
});

test('price rows belong to one RFQ only', () => {
  assert(isRowOf({ itemName: 'Supply of X (LEAD-3056)' }, 'LEAD-3056'));
  assert(!isRowOf({ itemName: 'Supply of X (LEAD-13056)' }, 'LEAD-3056'));
});

test('lists only the values the RFQ states differently', () => {
  const quote = { cap: 10, span: 23.6, hol: 8, bay: 88, qty: 2, hoistMake: 'Carlstahl' };
  const rfq = { cap: 10, span: 23.5, hol: 8, bay: '', qty: 1, hoistMake: 'Carlstahl' };
  assert.deepEqual(rfqDifferences(quote, rfq).map((d) => [d.key, d.value]), [['span', 23.5], ['qty', 1]]);
});

test('a repeated lead number resolves to the same customer', () => {
  const leads = [{ Sr: 1, 'Company Name': 'A' }, { Sr: 1, 'Company Name': 'B' }];
  assert.equal(findLinkedLead(leads, 'LEAD-1', 'b', (l) => String(l.Sr)), leads[1]);
  assert.equal(findLinkedLead(leads, '', 'b', (l) => String(l.Sr)), null);
});
