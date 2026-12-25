import test from 'node:test';
import assert from 'node:assert/strict';
import { packBays } from './fitTechnicalAnnexures.js';

const size = { first: 150, other: 150, tail: 250, limit: 1000 };

test('bays share a page while there is space', () => {
  assert.deepEqual(packBays([200, 200], size), [2]);
  assert.deepEqual(packBays([100, 100, 100, 100], size), [4]);
});

test('the last bay moves on when the totals and scope would not fit', () => {
  assert.deepEqual(packBays([300, 350], size), [1, 1]);
});

test('every bay is printed once', () => {
  assert.deepEqual(packBays([400, 400, 400, 400, 400], size), [2, 2, 1]);
  assert.deepEqual(packBays([2000, 100], size), [1, 1]);
  assert.deepEqual(packBays([], size), []);
});
