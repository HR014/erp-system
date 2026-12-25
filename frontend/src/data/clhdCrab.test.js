import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClhd10Specs } from './clhdCrab.js';

const value = (hol, key) => buildClhd10Specs({ hol, makeLabel: 'x' }).find((row) => row.key === key).value;

test('CLHD 10 lift data follows the Rev-D data sheet', () => {
  for (const [hol, gauge, i, h, weight] of [
    [5, '1250 / 1400 mm', '100 mm', '690 mm', '940 / 955 kg'],
    [9, '1400 / 1800 mm', '150 mm', '690 mm', '980 / 1005 kg'],
    [10, '1800 / 2400 mm', '200 mm', '690 / 1244 mm', '1030 / 1150 kg'],
    [18, '2240 mm', '300 mm', '1006 mm', '1200 kg'],
  ]) {
    assert.equal(value(hol, 'Track Gauge'), gauge);
    assert.equal(value(hol, 'Hook Displacement (I)'), i);
    assert.equal(value(hol, 'Hook Centre to CT Rail (H)'), h);
    assert.equal(value(hol, 'Hoist Weight'), weight);
  }
  assert.match(value(20, 'Hoist Weight'), /To be confirmed/);
});
