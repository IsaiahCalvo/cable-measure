import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadLineDimensionInput() {
  const source = await readFile(new URL('../src/app/line-dimension-input.js', import.meta.url), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'line-dimension-input.js' });
  return sandbox.window.TakeoffLineDimensionInput;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('typed line length previews in the cursor direction and commits on Enter', async () => {
  const lineDimensionInput = await loadLineDimensionInput();
  const redraws = [];
  const state = {
    mode: 'measure',
    inProgress: {
      type: 'measure',
      page: 1,
      points: [{ x: 10, y: 10 }],
    },
  };
  let finishCount = 0;
  const controller = lineDimensionInput.createController({
    state,
    scaleForPage: () => 10,
    parseLengthInUnit: value => Number(value) * 12,
    sanitizeDimensionInput: value => value,
    unitLabel: () => 'ft',
    cursorPoint: () => ({ x: 10, y: 30 }),
    finishMeasurement: () => { finishCount += 1; },
    redraw: point => redraws.push(point),
    showStatus() {},
  });

  assert.equal(controller.handleKey({ key: '6' }), true);
  assert.equal(state.inProgress.dimensionInput, '6');
  assert.deepEqual(plain(redraws[0]), { x: 10, y: 730 });
  assert.deepEqual(plain(controller.promptModel()), {
    title: 'Line · Length',
    step: 'Type length · Enter to set',
    metricText: 'L 6 ft · Enter to set',
  });

  assert.equal(controller.handleKey({ key: 'Enter' }), true);
  assert.equal(finishCount, 1);
  assert.deepEqual(plain(state.inProgress.points), [
    { x: 10, y: 10 },
    { x: 10, y: 730 },
  ]);
});

test('typed line length ignores freehand, calibration, and multi-segment drafts', async () => {
  const lineDimensionInput = await loadLineDimensionInput();
  for (const state of [
    { mode: 'measure', inProgress: null, freehandDraft: { rawPoints: [{ x: 0, y: 0 }] } },
    { mode: 'calibrate', inProgress: { type: 'calib', points: [{ x: 0, y: 0 }] } },
    { mode: 'measure', inProgress: { type: 'measure', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] } },
  ]) {
    const controller = lineDimensionInput.createController({
      state,
      scaleForPage: () => 10,
      parseLengthInUnit: Number,
      sanitizeDimensionInput: value => value,
      unitLabel: () => 'ft',
      cursorPoint: () => ({ x: 1, y: 0 }),
      finishMeasurement() {},
      redraw() {},
      showStatus() {},
    });
    assert.equal(controller.handleKey({ key: '6' }), false);
  }
});
