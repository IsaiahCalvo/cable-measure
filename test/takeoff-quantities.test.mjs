import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadQuantities() {
  const source = await readFile(new URL('../src/app/takeoff-quantities.js', import.meta.url), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'takeoff-quantities.js' });
  return sandbox.window.TakeoffQuantities;
}

test('waste and multiplier inflate order quantity without changing net', async () => {
  const qty = await loadQuantities();
  assert.equal(qty.orderQuantity(100, 10, 1, 'linear'), 110);
  assert.equal(qty.orderQuantity(100, 10, 2, 'area'), 220);
  assert.equal(qty.orderQuantity(1.2, 10, 1, 'count'), 1);
  assert.equal(qty.orderQuantity(10, 10, 1, 'count'), 11);
  assert.equal(qty.normalizeWastePercent(-4), 0);
  assert.equal(qty.normalizeMultiplier(0), 1);
});

test('count measurements stay scaled and report EA, not length', async () => {
  const qty = await loadQuantities();
  const count = { shape: { active: 'count' }, countQuantity: 3, lengthInches: null };
  assert.equal(qty.measurementRole(count), 'count');
  assert.equal(qty.isQuantityScaled(count), true);
  assert.equal(qty.netQuantity(count, 'ft'), 3);
  assert.equal(qty.canvasLabel(count), '3 ea');
});

test('area measurements convert square inches into the active unit', async () => {
  const qty = await loadQuantities();
  const area = { area: { enabled: true }, areaSqInches: 144 };
  assert.equal(qty.measurementRole(area), 'area');
  assert.equal(qty.netQuantity(area, 'ft'), 1);
  assert.equal(qty.quantityUnitLabel('area', 'ft'), 'ft\u00b2');
});

test('buy list groups path runs into net and waste-adjusted order quantities', async () => {
  const qty = await loadQuantities();
  const rows = qty.buildBuyList([
    {
      pathTemplateId: 't',
      pathId: 'carpet',
      pathName: 'Carpet',
      pathCategoryName: 'Finish',
      takeoffRole: 'area',
      area: { enabled: true },
      areaSqInches: 1440,
      wastePercent: 10,
      multiplier: 1,
      page: 1,
    },
    {
      pathTemplateId: 't',
      pathId: 'carpet',
      pathName: 'Carpet',
      takeoffRole: 'area',
      area: { enabled: true },
      areaSqInches: 1440,
      wastePercent: 10,
      page: 1,
    },
    {
      pathTemplateId: 't',
      pathId: 'base',
      pathName: 'Base',
      lengthInches: 120,
      wastePercent: 5,
      page: 1,
    },
  ], { unit: 'ft' });

  const carpet = rows.find(row => row.pathId === 'carpet');
  const base = rows.find(row => row.pathId === 'base');
  assert.equal(carpet.role, 'area');
  assert.equal(carpet.net, 20);
  assert.equal(carpet.order, 22);
  assert.equal(base.role, 'linear');
  assert.equal(base.net, 10);
  assert.equal(base.order, 10.5);
  const summary = qty.summarizeBuyList(rows, 'ft');
  assert.match(summary.totalText, /10\.50 ft/);
  assert.match(summary.totalText, /22\.00 ft/);
});
