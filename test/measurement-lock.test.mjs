import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadMeasurementLock() {
  const source = await readFile(new URL('../src/app/measurement-lock.js', import.meta.url), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'measurement-lock.js' });
  return sandbox.window.TakeoffMeasurementLock;
}

test('measurement lock policy authorizes edits from one shared state check', async () => {
  const lock = await loadMeasurementLock();
  const unlocked = { id: 1 };
  const locked = { id: 2, locked: true };

  assert.equal(lock.isLocked(unlocked), false);
  assert.equal(lock.isLocked(locked), true);
  assert.equal(lock.canEdit(unlocked), true);
  assert.equal(lock.canEdit(locked), false);
  assert.equal(lock.canEdit(null), false);
  assert.deepEqual(JSON.parse(JSON.stringify(lock.editableMeasurements([locked, unlocked]))), [unlocked]);
});
