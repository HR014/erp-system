import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEotCosting, eotPanelChoice } from './craneTemplates.js';

for (const isDoubleGirder of [false, true]) {
  test((isDoubleGirder ? 'DGEOT' : 'SGEOT') + ' component scope and quantity basis', () => {
    const run = options => calculateEotCosting({
      isDoubleGirder, capacity: 5, span: 16, qty: 2, profitMarginPct: 25, ...options
    });
    const base = run({});
    for (const [key, value, unitDelta] of [
      ['limitsPendant', false, -12000], ['festoonCable', false, -16 * 5000],
      ['currentCollector', false, -6000], ['includeLoadCell', true, 75000],
      ['includeRrc', true, 45000], ['includeAntiCollision', true, 15000],
      ['panelChoice', 'none', isDoubleGirder ? -165000 : -95000],
      ['panelChoice', 'vfdPanelDg', isDoubleGirder ? 0 : 70000]
    ]) {
      const after = run({ [key]: value }).summary;
      assert.equal(after.projectCostBeforeMargin - base.summary.projectCostBeforeMargin, unitDelta * 2, key);
      assert.equal(after.projectCostWithMargin - base.summary.projectCostWithMargin, unitDelta * 2.5, key);
    }
    const noSite = run({ installation:false, transportSite:false });
    assert.equal(base.summary.projectCostWithMargin - noSite.summary.projectCostWithMargin,
      30000 + 2 * (isDoubleGirder ? 125000 : 75000));
    assert(!noSite.lineItems.some(item => /Commissioning|Transportation/.test(item.itemName)));
    const custom = run({customSheet:{rows:[{id:'currentCollector',rate:9050}]}});
    assert.equal(custom.summary.rawCraneCost - base.summary.rawCraneCost, 3050);
  });
}
test('automatic panel selection and single panel overrides', () => {
  assert.equal(eotPanelChoice(false, 5), 'vfdPanelSg');
  assert.equal(eotPanelChoice(false, 7.5), 'vfdPanelDg');
  assert.equal(eotPanelChoice(true, 5, 'vfdPanelSg'), 'vfdPanelDg');
  assert.equal(eotPanelChoice(true, 5, 'none'), 'none');
});
