import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadPolarLock() {
  const source = await readFile(new URL('../src/app/polar-lock.js', import.meta.url), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'polar-lock.js' });
  return sandbox.window.TakeoffPolarLock;
}

test('polar lock snaps near 45-degree family and leaves other angles alone', async () => {
  const polar = await loadPolarLock();
  const from = { x: 10, y: 10 };
  const nearRight = polar.snapToPolarFamily(from, { x: 40, y: 11 }, { toleranceDeg: 4 });
  const diagonal = polar.snapToPolarFamily(from, { x: 40, y: 40.2 }, { toleranceDeg: 4 });
  const offAxis = polar.snapToPolarFamily(from, { x: 40, y: 22 }, { toleranceDeg: 4 });

  assert.equal(nearRight.locked, true);
  assert.equal(nearRight.angleDeg, 0);
  assert.equal(nearRight.point.y, 10);
  assert.equal(diagonal.locked, true);
  assert.equal(diagonal.angleDeg, 45);
  assert.equal(offAxis.locked, false);
  assert.equal(offAxis.point.y, 22);
});

test('shift without polar lock keeps 15-degree steps', async () => {
  const polar = await loadPolarLock();
  const from = { x: 0, y: 0 };
  const snapped = polar.snapDraftPoint(from, { x: 10, y: 1 }, { shiftKey: true, polarLock: false });
  assert.equal(snapped.y, 0);
});

test('polar lock with shift forces the 45-degree family even far from axis', async () => {
  const polar = await loadPolarLock();
  const from = { x: 0, y: 0 };
  const snapped = polar.snapDraftPoint(from, { x: 10, y: 4 }, { shiftKey: true, polarLock: true });
  assert.ok(Math.abs(snapped.y) < 0.001 || Math.abs(snapped.x - snapped.y) < 0.001);
});
