import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

async function loadCircleArcTool() {
  const [geometry, measurements, source] = await Promise.all([
    readFile(new URL('../src/app/geometry.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/app/measurements.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/app/circle-arc-tool.js', import.meta.url), 'utf8'),
  ]);
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(geometry, sandbox, { filename: 'geometry.js' });
  vm.runInContext(measurements, sandbox, { filename: 'measurements.js' });
  vm.runInContext(source, sandbox, { filename: 'circle-arc-tool.js' });
  return sandbox.window.TakeoffCircleArcTool;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('draft prompt model names circle and arc modes with the next required point', async () => {
  const tool = await loadCircleArcTool();

  assert.deepEqual(plain(tool.promptModel({ mode: 'circle-radius' })), {
    title: 'Circle · Radius',
    step: 'Pick center point',
    metricText: '',
  });
  assert.deepEqual(plain(tool.promptModel({ mode: 'circle-radius', draft: { mode: 'circle-radius', points: [{ x: 0, y: 0 }] }, metricText: 'R 10 ft | D 20 ft' })), {
    title: 'Circle · Radius',
    step: 'Pick radius point',
    metricText: 'R 10 ft | D 20 ft',
  });
  assert.deepEqual(plain(tool.promptModel({ mode: 'circle-3p', draft: { mode: 'circle-3p', points: [{}, {}] } })), {
    title: 'Circle · 3-point',
    step: 'Pick third point on circle',
    metricText: '',
  });
  assert.deepEqual(plain(tool.promptModel({ mode: 'arc-center', draft: { mode: 'arc-center', points: [{}, {}] }, metricText: 'Angle 90.0 deg | 1.571 rad' })), {
    title: 'Arc · Center',
    step: 'Pick end point',
    metricText: 'Angle 90.0 deg | 1.571 rad',
  });
  assert.equal(tool.promptModel({ mode: 'line' }), null);
});

test('circle geometry keeps the source tool dimension and handle point', async () => {
  const tool = await loadCircleArcTool();

  assert.deepEqual(plain(tool.geometryFromPoints('circle-radius', [
    { x: 10, y: 10 },
    { x: 10, y: 18 },
  ])), {
    kind: 'circle',
    circle: { center: { x: 10, y: 10 }, radius: 8 },
    circleDimension: 'radius',
    handlePoint: { x: 10, y: 18 },
  });

  assert.deepEqual(plain(tool.geometryFromPoints('circle-diameter', [
    { x: 10, y: 10 },
    { x: 10, y: 26 },
  ])), {
    kind: 'circle',
    circle: { center: { x: 10, y: 10 }, radius: 8 },
    circleDimension: 'diameter',
    handlePoint: { x: 10, y: 26 },
  });
});

test('circle canvas labels show only the dimension used to draw the circle', async () => {
  const circleArcTool = await loadCircleArcTool();
  const tool = circleArcTool.createTool({
    state: {},
    scaleForPage: () => 2,
    pxToInches: px => px / 2,
    formatLen: inches => inches.toFixed(1),
    unitLabel: () => 'ft',
  });
  const base = {
    page: 1,
    drawType: 'circle',
    circle: { center: { x: 0, y: 0 }, radius: 10 },
  };

  assert.equal(tool.measurementCanvasLabel({
    ...base,
    shape: { active: 'circle', circleDimension: 'radius' },
  }), 'R 5.0 ft');
  assert.equal(tool.measurementCanvasLabel({
    ...base,
    shape: { active: 'circle', circleDimension: 'diameter' },
  }), 'D 10.0 ft');
});

test('typed radius and diameter values commit the matching circle dimension', async () => {
  const circleArcTool = await loadCircleArcTool();
  for (const [mode, input, expectedRadius] of [
    ['circle-radius', '6', 720],
    ['circle-diameter', '8', 480],
  ]) {
    const created = [];
    const state = {
      mode: 'measure',
      measurements: [],
      selectedId: null,
      circleArcDraft: {
        mode,
        page: 1,
        points: [{ x: 10, y: 10 }],
        previewPoint: { x: 10, y: 20 },
      },
    };
    const tool = circleArcTool.createTool({
      state,
      scaleForPage: () => 10,
      parseLengthInUnit: value => Number(value) * 12,
      sanitizeDimensionInput: value => value,
      unitLabel: () => 'ft',
      measurementCommands: {
        createCircleMeasurement: options => {
          created.push(options);
          return { id: 1, page: 1, drawType: 'circle', shape: { active: 'circle', circleDimension: options.circleDimension }, circle: options.circle };
        },
      },
      measurementWorkflows: {
        appendMeasurementResult: ({ measurements, measurement }) => ({
          measurements: [...measurements, measurement],
          selectedId: measurement.id,
        }),
      },
      palette: [],
      currentPage: () => 1,
      activePathForNewRun: () => null,
      allocateRunName: () => 'Run 1',
      allocateMeasurementPanelOrder: () => 1,
      createHistorySnapshot: () => ({}),
      recordHistory() {},
      renderList() {},
      redraw() {},
      showStatus() {},
      focusMeasurementName() {},
      setMeasurements(measurements) { state.measurements = measurements; },
    });

    assert.equal(tool.handleDimensionInputKey({ key: input }), true);
    assert.equal(state.circleArcDraft.dimensionInput, input);
    assert.match(tool.draftPromptModel(mode).metricText, new RegExp(`^[RD] ${input} ft · Enter to set$`));
    assert.equal(tool.handleDimensionInputKey({ key: 'Enter' }), true);

    assert.equal(created.length, 1);
    assert.equal(created[0].circleDimension, mode === 'circle-diameter' ? 'diameter' : 'radius');
    assert.equal(created[0].circle.radius, expectedRadius);
    assert.deepEqual(plain(created[0].handlePoint), {
      x: 10,
      y: 10 + Number(input) * 12 * 10,
    });
    assert.equal(state.circleArcDraft, null);
  }
});
