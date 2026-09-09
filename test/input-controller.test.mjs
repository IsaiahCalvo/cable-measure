import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadInputController() {
  const source = await readFile(new URL('../src/app/input-controller.js', import.meta.url), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'input-controller.js' });
  return sandbox.window.TakeoffInputController;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('isTextEntryTarget ignores editable form fields but allows read-only inputs', async () => {
  const input = await loadInputController();

  assert.equal(input.isTextEntryTarget({ tagName: 'INPUT', readOnly: false, disabled: false }), true);
  assert.equal(input.isTextEntryTarget({ tagName: 'INPUT', readOnly: true, disabled: false }), false);
  assert.equal(input.isTextEntryTarget({ tagName: 'TEXTAREA' }), true);
  assert.equal(input.isTextEntryTarget({ tagName: 'SELECT' }), true);
  assert.equal(input.isTextEntryTarget({ tagName: 'DIV', isContentEditable: true }), true);
});

test('isTextEntryTarget allows non-text input controls to keep global hotkeys active', async () => {
  const input = await loadInputController();

  assert.equal(input.isTextEntryTarget({ tagName: 'INPUT', type: 'file', readOnly: false, disabled: false }), false);
  assert.equal(input.isTextEntryTarget({ tagName: 'INPUT', type: 'checkbox', readOnly: false, disabled: false }), false);
  assert.equal(input.isTextEntryTarget({ tagName: 'INPUT', type: 'button', readOnly: false, disabled: false }), false);
  assert.equal(input.isTextEntryTarget({ tagName: 'INPUT', type: 'number', readOnly: false, disabled: false }), true);
  assert.equal(input.isTextEntryTarget({ tagName: 'INPUT', type: 'text', readOnly: false, disabled: false }), true);
});

test('describeKeyDown maps command shortcuts before single-key modes', async () => {
  const input = await loadInputController();
  const state = { mode: 'measure', inProgressPointCount: 2, selectedId: 9, spaceHeld: false };

  assert.deepEqual(plain(input.describeKeyDown({ key: 'z', metaKey: true, shiftKey: false }, state)), { action: 'undo', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'Z', ctrlKey: true, shiftKey: true }, state)), { action: 'redo', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'y', ctrlKey: true }, state)), { action: 'redo', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'c', metaKey: true }, state)), { action: 'copy', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'd', metaKey: true }, state)), { action: 'duplicate', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'D', ctrlKey: true }, state)), { action: 'duplicate', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'x', ctrlKey: true }, state)), { action: 'cut', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'v', metaKey: true }, state)), { action: 'paste', preventDefault: true });
});

test('describeKeyDown maps modal keys from current input state', async () => {
  const input = await loadInputController();

  assert.deepEqual(plain(input.describeKeyDown({ key: ' ' }, { mode: 'measure', spaceHeld: false })), {
    action: 'space-pan-start',
    preventDefault: true,
    previousMode: 'measure',
  });
  assert.deepEqual(plain(input.describeKeyDown({ key: ' ' }, { mode: 'pan', spaceHeld: true })), {
    action: 'space-pan-repeat',
    preventDefault: true,
  });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'Shift' }, { mode: 'selection', selectedId: 2 })), { action: 'shift-down', redraw: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'Shift' }, { mode: 'selection', selectedIds: [2, 3] })), { action: 'shift-down', redraw: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'Escape' }, {})), { action: 'escape' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'Enter' }, { mode: 'measure', inProgressPointCount: 2 })), { action: 'finish-measurement' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'Delete' }, { mode: 'selection', selectedId: 2 })), {
    action: 'delete-selection',
    preventDefault: true,
  });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'Backspace' }, { mode: 'selection', selectedIds: [2, 3] })), {
    action: 'delete-selection',
    preventDefault: true,
  });
});

test('describeKeyDown maps mode hotkeys and skips text targets', async () => {
  const input = await loadInputController();

  assert.equal(input.describeKeyDown({ key: 'm' }, { target: { tagName: 'INPUT', readOnly: false } }), null);
  assert.deepEqual(plain(input.describeKeyDown({ key: 'v' }, {})), { action: 'set-mode', mode: 'selection' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'C' }, {})), { action: 'set-mode', mode: 'calibrate' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'm' }, {})), { action: 'set-mode', mode: 'measure' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'M', shiftKey: true }, {})), { action: 'set-mode', mode: 'measure' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'p' }, {})), { action: 'set-mode', mode: 'pan' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'e' }, {})), { action: 'set-draw-tool', tool: 'circle' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'A' }, {})), { action: 'set-draw-tool', tool: 'arc' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'r' }, {})), { action: 'set-draw-mode', drawMode: 'area' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'n' }, {})), { action: 'set-draw-mode', drawMode: 'count' });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'o' }, {})), { action: 'toggle-polar-lock', preventDefault: true });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'f' }, {})), { action: 'fit-view' });
});

test('describeKeyDown maps X to the Snap to paths toggle', async () => {
  const input = await loadInputController();

  assert.deepEqual(plain(input.describeKeyDown({ key: 'x' }, {})), {
    action: 'toggle-snap-to-paths',
    preventDefault: true,
  });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'X', shiftKey: true }, {})), {
    action: 'toggle-snap-to-paths',
    preventDefault: true,
  });
  assert.equal(input.describeKeyDown({ key: 'x' }, { target: { tagName: 'INPUT', readOnly: false } }), null);
});

test('describeKeyDown maps Shift+L to performance log save', async () => {
  const input = await loadInputController();

  assert.deepEqual(plain(input.describeKeyDown({ key: 'L', shiftKey: true }, {})), {
    action: 'save-performance-log',
    preventDefault: true,
  });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'L', shiftKey: true, metaKey: true }, {})), {
    action: 'save-performance-log',
    preventDefault: true,
  });
  assert.deepEqual(plain(input.describeKeyDown({ key: 'L', shiftKey: true, ctrlKey: true }, {})), {
    action: 'save-performance-log',
    preventDefault: true,
  });
  assert.equal(input.describeKeyDown({ key: 'l', shiftKey: true }, { target: { tagName: 'INPUT', readOnly: false } }), null);
});

test('describeKeyUp maps space and shift release actions', async () => {
  const input = await loadInputController();

  assert.deepEqual(plain(input.describeKeyUp({ key: ' ' }, { mode: 'pan', prevMode: 'measure', isPanning: true })), {
    action: 'space-up',
    restoreMode: 'measure',
    stopPanning: true,
  });
  assert.deepEqual(plain(input.describeKeyUp({ key: 'Shift' }, { mode: 'selection', selectedId: 2 })), {
    action: 'shift-up',
    redraw: true,
  });
  assert.deepEqual(plain(input.describeKeyUp({ key: 'Shift' }, { mode: 'selection', selectedIds: [2, 3] })), {
    action: 'shift-up',
    redraw: true,
  });
  assert.equal(input.describeKeyUp({ key: 'a' }, {}), null);
});
