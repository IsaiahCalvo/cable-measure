import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadScaleCheck() {
  const source = await readFile(new URL('../src/app/scale-check.js', import.meta.url), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'scale-check.js' });
  return sandbox.window.TakeoffScaleCheck;
}

test('scale check grades printed dimensions against the current calibration', async () => {
  const check = await loadScaleCheck();
  assert.equal(check.checkDimension({ measuredInches: 12, statedInches: 12 }).kind, 'good');
  assert.equal(check.checkDimension({ measuredInches: 12.1, statedInches: 12 }).kind, 'good');
  assert.equal(check.checkDimension({ measuredInches: 12.4, statedInches: 12 }).kind, 'warn');
  assert.equal(check.checkDimension({ measuredInches: 24, statedInches: 12 }).kind, 'bad');
  assert.equal(check.checkDimension({ measuredInches: 12 }).kind, 'unknown');
});

test('scale check converts a drawn pixel length through the page scale', async () => {
  const check = await loadScaleCheck();
  assert.equal(check.measuredInchesFromPixels(36, 3), 12);
  assert.equal(check.measuredInchesFromPixels(36, null), null);
});
