import test from 'node:test';
import assert from 'node:assert/strict';
import { findLinkedLead, isRowOf, leadPatchFromQuotation, mergedInputs, mergedRef, rfqDifferences, splitQuotationValue } from './mergedRfq.js';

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
  assert.deepEqual(rfqDifferences(quote, rfq, true).map((d) => [d.key, d.missing]), [['span', false], ['bay', true], ['qty', false]]);
});

test('a repeated lead number resolves to the same customer', () => {
  const leads = [{ Sr: 1, 'Company Name': 'A' }, { Sr: 1, 'Company Name': 'B' }];
  assert.equal(findLinkedLead(leads, 'LEAD-1', 'b', (l) => String(l.Sr)), leads[1]);
  assert.equal(findLinkedLead(leads, '', 'b', (l) => String(l.Sr)), null);
});

test('updates only the changed RFQ values in the lead tracker', () => {
  const lead = {
    'Product Type': 'Single Girder EOT Crane',
    'Capacity / Specs': 'Qty: 1 | SWL: 10 | Span: 23.5m | Travel: 88 | HOL: 8m | Duty: Class II / M5',
    rfqDetails: { equipType: 'eot', jib: { angle: '360' }, eot: { swl: '10', qty: '1', span: '23.5m', duty: 'M5', scope: { rail: 'Vendor' } } }
  };
  const patch = leadPatchFromQuotation(lead, [
    { key: 'span', current: 23.6 }, { key: 'qty', current: 2 }, { key: 'type', current: 'Double Girder EOT (DGEOT)' }
  ]);
  assert.equal(patch['Capacity / Specs'], 'Qty: 2 | SWL: 10 | Span: 23.6m | Travel: 88 | HOL: 8m | Duty: Class II / M5');
  assert.equal(patch['Product Type'], 'Double Girder EOT Crane');
  assert.deepEqual(patch.rfqDetails.eot, { swl: '10', qty: '2', span: '23.6m', duty: 'M5', scope: { rail: 'Vendor' }, subtype: 'Double Girder EOT Crane' });
  assert.deepEqual(patch.rfqDetails.jib, { angle: '360' });
  assert.equal(lead.rfqDetails.eot.qty, '1');
  assert(!('Remarks' in patch));
});

test('splits the quotation value between its RFQs', () => {
  const items = [{ itemName: 'Main', quantity: 1, unitPrice: 750 }, { itemName: 'Other (LEAD-2)', quantity: 1, unitPrice: 250 }];
  assert.deepEqual(splitQuotationValue(items, 1000, 900, ['LEAD-2']), { main: 675, others: { 'LEAD-2': 225 } });
  assert.deepEqual(splitQuotationValue(items.slice(0, 1), 750, 750, ['LEAD-2']), { main: 750, others: {} });
});

test('sending our hoist make also takes the hoist out of customer scope', () => {
  const lead = { rfqDetails: { equipType: 'jib', jib: { hoistMake: 'Malgudi Make', scope: { hoist: 'Customer Scope', crane: 'Vendor Scope' } } } };
  const patch = leadPatchFromQuotation(lead, [{ key: 'hoistMake', current: 'Carlstahl' }]);
  assert.equal(patch.rfqDetails.jib.hoistMake, 'Carl Stahl Craftsman Make');
  assert.deepEqual(patch.rfqDetails.jib.scope, { hoist: 'Vendor Scope', crane: 'Vendor Scope' });
  assert.equal(lead.rfqDetails.jib.scope.hoist, 'Customer Scope');
});
