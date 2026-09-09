import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadWorkspaceStore() {
  const source = await readFile(new URL('../src/app/workspace-store.js', import.meta.url), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'workspace-store.js' });
  return sandbox.window.TakeoffWorkspaceStore;
}

test('workspace snapshot keeps measurements, scales, and plan bytes without live pdf objects', async () => {
  const storeApi = await loadWorkspaceStore();
  const bytes = new Uint8Array([1, 2, 3]).buffer;
  const payload = storeApi.serializeWorkspace({
    unit: 'ft',
    polarLock: true,
    documents: [{
      id: 7,
      name: 'Plan.pdf',
      pdf: { not: 'serializable-live-doc' },
      pdfSourceData: bytes,
      measurements: [{ id: 1, name: 'Run 1', lengthInches: 12 }],
      pageScales: { 1: 8 },
    }],
  });

  assert.equal(payload.version, 1);
  assert.equal(payload.polarLock, true);
  assert.equal(payload.documents[0].pdf, undefined);
  assert.equal(payload.documents[0].sourceKind, 'pdf');
  assert.equal(payload.documents[0].sourceBytes, bytes);
  assert.equal(payload.documents[0].measurements[0].name, 'Run 1');
  assert.equal(storeApi.canRestore(payload), true);
  assert.equal(storeApi.canRestore({ version: 1, documents: [] }), false);
});

test('workspace store round-trips through the memory fallback when IndexedDB is missing', async () => {
  const storeApi = await loadWorkspaceStore();
  const store = storeApi.createWorkspaceStore({ indexedDB: null });
  const bytes = new Uint8Array([9, 8]).buffer;
  await store.save({
    documents: [{ id: 1, name: 'A.pdf', pdfSourceData: bytes, measurements: [{ id: 2 }] }],
  });
  const loaded = await store.load();
  assert.equal(loaded.documents[0].name, 'A.pdf');
  assert.equal(loaded.documents[0].sourceBytes, bytes);
});
