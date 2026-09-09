import * as pdfjsLib from 'pdfjs-dist/build/pdf.js'; import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'; import './export-utils.js';
import './calibration-utils.js?v=scale-reference-1'; import './app/decimal-input.js';
import './app/path-aggregation.js'; import './app/sidebar.js?v=single-page-tabs-1'; import './app/sidebar-view.js?v=single-page-tabs-1'; import './app/sidebar-controller.js?v=sidebar-row-selection-1'; import './app/measurement-lock.js?v=kal-96-lock-1'; import './app/length-edit-controller.js?v=kal-96-lock-2';
import './app/path-templates.js'; import './app/path-style-renderer.js?v=preview-panel-icon-1'; import './app/path-dock.js'; import './app/path-settings.js';
import './app/path-template-store.js'; import './app/path-template-view.js?v=preview-panel-fit-2';
import './app/state.js?v=merge-name-counters-1'; import './app/selection-controller.js?v=kal-96-lock-2';
import './app/geometry.js';
import './app/measurements.js?v=area-fill-1';
import './app/run-details.js'; import './app/run-detail-modal.js'; import './app/measurement-commands.js?v=kal-96-lock-2';
import './app/measurement-workflows.js'; import './app/line-dimension-input.js'; import './app/unmerge-path-modal.js?v=unmerge-auto-1'; import './app/circle-arc-tool.js'; import './app/tool-mode-menu.js';
import './app/page-state.js';
import './app/continuous-scroll.js';
import './app/continuous-renderer.js?v=shell-layout-1'; import './app/continuous-prewarm.js';
import './app/continuous-measurements.js';
import './app/hit-testing.js'; import './app/marquee-controller.js'; import './app/marquee-pointer-controller.js';
import './app/viewer.js';
import './app/pdf-page-cache.js';
import './app/pdf-engine.js';
import './app/pdf-detail-tile.js';
import './app/performance-logger.js'; import './app/performance-controller.js';
import './app/input-controller.js'; import './app/context-menu-controller.js?v=kal-96-lock-2';
import './app/pointer-controller.js';
import './app/pointer-workflow.js?v=transform-resize-1';
import './app/document-loader.js';
import './app/document-adapters.js';
import './app/document-store.js?v=merge-name-counters-1';
import './app/export-controller.js';
import './app/calibration-controller.js?v=scale-reference-1';
import './app/calibration-workflow.js?v=scale-reference-1';
import './app/svg-renderer.js?v=kal-96-lock-1';
import './app/history.js?v=merge-name-counters-1';
import './app/units.js?v=unit-squared-1';
import './app/tooltip-controller.js';
import './app/average-qa-fixture.js';
import './app/polar-lock.js';
import './app/takeoff-quantities.js';
import './app/scale-check.js';
import './app/workspace-store.js';
import './app/takeoff-session.js';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
// ------- State -------
const ONBOARDING_STATUS_KEY = 'cableRunStatusSeen';
const stateStore = window.TakeoffState;
const pathTemplateStore = window.TakeoffPathTemplateStore.createPathTemplateStore();
const sidebarView = window.TakeoffSidebarView;
const sidebarController = window.TakeoffSidebarController;
const measurementLock = window.TakeoffMeasurementLock;
const pathSettings = window.TakeoffPathSettings;
const pointerController = window.TakeoffPointerController;
const pointerWorkflow = window.TakeoffPointerWorkflow;
const documentLoader = window.TakeoffDocumentLoader;
const documentAdapters = window.TakeoffDocumentAdapters;
const documentStore = window.TakeoffDocumentStore;
const exportController = window.TakeoffExportController;
const calibrationController = window.TakeoffCalibrationController;
const calibrationWorkflow = window.TakeoffCalibrationWorkflow;
const contextMenuController = window.TakeoffContextMenuController; const measurementWorkflows = window.TakeoffMeasurementWorkflows; let toolModeController = null;
const pageState = window.TakeoffPageState;
const continuousScroll = window.TakeoffContinuousScroll;
const continuousRenderer = window.TakeoffContinuousRenderer;
const continuousPrewarm = window.TakeoffContinuousPrewarm;
const continuousMeasurements = window.TakeoffContinuousMeasurements;
const unitModel = window.TakeoffUnits, runDetailModalModel = window.TakeoffRunDetailModal;
const tooltipController = window.TakeoffTooltipController;
const polarLock = window.TakeoffPolarLock;
const pdfEngine = window.TakeoffPdfEngine;
const performanceLogger = window.TakeoffPerformanceLogger.createPerformanceLogger();
const state = stateStore.createInitialState({ pathTemplateState: pathTemplateStore.load() });
const takeoffSession = window.TakeoffSession.createTakeoffSession({ state });
pathTemplateStore.save(state);
performanceLogger.startFrameSampling(); window.TakeoffPerformanceLog = performanceLogger;
const {
  parsePageRange,
  computePxPerInch,
  pdfContinuousScrollEligibility,
  applyScaleToPages,
  clearPageScale,
  recomputeLengthsForPage: recomputePageLengths,
} = window.TakeoffCalibrationUtils;

function currentPage() { return pageState.currentPage(state); } function totalPages() { return pageState.totalPages(state); } function documentPageCount() { return pageState.documentPageCount(state); }
function updateSidebarScopeChrome(model) {
  sidebarController.applyScopeChrome({ scopeTabs: $('scopeTabs'), totalHeading: $('totalHeading'), entireTotal: $('entireTotal'), tabs: document.querySelectorAll('.tab'), model });
}
function scaleHudText() { return unitModel.scaleHudText({ pxPerInch: state.pxPerInch, unit: state.unit }); }
function updateCursorHud() {
  const x = state.cursorImg ? state.cursorImg.x.toFixed(0) : '—';
  const y = state.cursorImg ? state.cursorImg.y.toFixed(0) : '—';
  $('cursorPos').innerHTML = `<span class="hud-part">scale: <strong>${scaleHudText()}</strong></span><span class="hud-part">x: <strong>${x}</strong></span><span class="hud-part">y: <strong>${y}</strong></span>`;
}
function updateScaleLabel() {
  $('resetScale').disabled = !state.pxPerInch;
  updateCursorHud();
  updateContinuousScrollControl();
}
function updatePageLabel() {
  const current = state.baseW ? currentPage() : '—';
  const total = state.baseW ? totalPages() : '—';
  $('pageLabel').innerHTML = `<span class="page-current">${current}</span><span class="page-sep">·</span><span>${total}</span>`;
  $('pageLabel').setAttribute('aria-label', state.baseW ? `Page ${current} of ${total}` : 'No page loaded');
  $('pageLabel').title = state.baseW ? `Page ${current} of ${total}` : 'No page loaded';
  updatePerformanceLogContext();
}

function continuousEligibility(page = state.pdfPage) { return pdfContinuousScrollEligibility(state, page); }
function continuousGroupPages(eligibility = continuousEligibility()) { return Array.isArray(eligibility?.pages) ? eligibility.pages : []; }
function cachedContinuousLayerMatches(pages, layer = $('continuousBasePages')) { return Boolean(state.cachedContinuousPageLayout && layer?.children?.length === pages.length && continuousRenderer.samePageNumbers(continuousRenderer.layoutPageNumbers(state.cachedContinuousPageLayout), pages)); }
function updateContinuousScrollControl(eligibility = continuousEligibility()) {
  if (!eligibility.eligible) state.continuousScrollMode = false;
  const model = continuousScroll.controlModel({ state, eligibility });
  const button = $('continuousScrollToggle'), divider = document.querySelector('.continuous-scroll-divider');
  button.hidden = divider.hidden = !model.visible; button.disabled = !model.enabled;
  button.classList.toggle('active', model.active); button.setAttribute('aria-pressed', model.ariaPressed); button.setAttribute('aria-label', model.ariaLabel);
  button.title = button.dataset.tooltip = model.title;
  if (model.enabled && !model.active) scheduleContinuousLayerPrewarm(eligibility);
  return model;
}
function focusContinuousPage(page = state.pdfPage) {
  const panY = continuousRenderer.panYForPage({ layout: state.continuousPageLayout, page, zoom: state.zoom, stageHeight: stage.clientHeight });
  if (Number.isFinite(panY)) state.panY = panY;
}

function syncContinuousPageFromView() {
  if (!state.continuousScrollMode || !state.continuousPageLayout) return;
  const page = continuousRenderer.nearestPageForViewport({ layout: state.continuousPageLayout, panY: state.panY, zoom: state.zoom, stageHeight: stage.clientHeight });
  if (!page || page === state.pdfPage) return;
  state.pdfPage = page; stateStore.syncCurrentPageScale(state, page);
  updatePageLabel(); updateScaleLabel(); renderList(); scheduleContinuousLayerBackfill([page], usesPdfDetailTile() ? pdfDetailTile.baseRenderScale(desiredPdfRenderScale()) : desiredPdfRenderScale());
}
function continuousExitPage() { return continuousRenderer.nearestPageForViewport({ layout: state.continuousPageLayout, panY: state.panY, zoom: state.zoom, stageHeight: stage.clientHeight }) || state.pdfPage; }
function applyContinuousEligibilityExit(eligibility = continuousEligibility()) {
  const result = continuousScroll.applyEligibilityExit({ state, eligibility, page: continuousExitPage() });
  if (result.exited) stateStore.syncCurrentPageScale(state, state.pdfPage); updateContinuousScrollControl(eligibility); return result;
}
async function exitContinuousScrollIfNeeded({ eligibility = continuousEligibility(), status = false, render = false, fit = false } = {}) {
  const result = applyContinuousEligibilityExit(eligibility);
  if (!result.exited) {
    if (render && state.continuousScrollMode && state.pdf && eligibility.eligible && !cachedContinuousLayerMatches(continuousGroupPages(eligibility))) { await renderPdfPage({ fit, resetInteraction: false }); saveActiveDocument(); return true; }
    return false;
  }
  if (render && state.pdf) await renderPdfPage({ fit, resetInteraction: false });
  else { updatePageLabel(); updateScaleLabel(); renderList(); redrawActivePreview(); }
  if (status) showStatus(result.reason, 2800, { force: true });
  saveActiveDocument(); return true;
}
function scheduleContinuousEligibilityCheck(options) { Promise.resolve().then(() => exitContinuousScrollIfNeeded(options)); }
function recomputeLengthsForPage(p) { recomputePageLengths(state.measurements, state.pageScales, p, measurementLengthPx, measurementAreaPx); }
function pageBoxForViewportAnchor(page = state.pdfPage) { return state.continuousScrollMode && state.continuousPageLayout ? continuousRenderer.pageBoxForPage(state.continuousPageLayout, page) : { x: 0, y: 0, width: state.baseW, height: state.baseH }; }
function constrainViewportPan() { const rect = stage.getBoundingClientRect(), box = pageBoxForViewportAnchor(state.pdfPage); const pan = viewerModel.constrainPanToBounds({ panX: state.panX, panY: state.panY, zoom: state.zoom, stageWidth: rect.width, stageHeight: rect.height, baseWidth: state.baseW, baseHeight: state.baseH, focusWidth: box?.width, focusHeight: box?.height, margin: VIEWPORT_BOUND_MARGIN }); state.panX = pan.panX; state.panY = pan.panY; }
function captureViewportAnchor(page = state.pdfPage) { const rect = stage.getBoundingClientRect(); const anchor = viewerModel.pageAnchorAtScreenPoint({ screenX: rect.width / 2, screenY: rect.height / 2, panX: state.panX, panY: state.panY, zoom: state.zoom, pageBox: pageBoxForViewportAnchor(page), baseWidth: state.baseW, baseHeight: state.baseH }); return anchor ? { ...anchor, page } : null; }
function restoreViewportAnchor(anchor) { const pan = viewerModel.panForPageAnchor({ anchor, zoom: state.zoom, pageBox: pageBoxForViewportAnchor(anchor?.page), baseWidth: state.baseW, baseHeight: state.baseH }); if (pan) { state.panX = pan.panX; state.panY = pan.panY; } }
const continuousPrewarmController = continuousPrewarm.createContinuousPrewarmController({ canPrewarm: eligibility => state.pdf && !state.continuousScrollMode && eligibility?.eligible, groupPages: continuousGroupPages, cachedMatches: cachedContinuousLayerMatches, samePageNumbers: continuousRenderer.samePageNumbers, prewarm: prewarmContinuousLayer }); let continuousLayerFillKey = 0;
function invalidateContinuousPrewarm() { continuousLayerFillKey += 1; continuousPrewarmController.invalidate(); state.cachedContinuousPageLayout = null; } function scheduleContinuousLayerPrewarm(eligibility = continuousEligibility()) { continuousPrewarmController.schedule(eligibility); }
async function prewarmContinuousLayer(pages, { isCurrent = () => true } = {}) { const stillCurrent = () => { const eligibility = continuousEligibility(); return isCurrent() && state.pdf && eligibility.eligible && continuousRenderer.samePageNumbers(continuousGroupPages(eligibility), pages); }; if (!stillCurrent()) return false; const baseScale = usesPdfDetailTile() ? pdfDetailTile.baseRenderScale(desiredPdfRenderScale()) : desiredPdfRenderScale(); const result = await continuousRenderer.renderContinuousPdf({ pageCount: state.pdfPages, pages, requestedScale: baseScale, maxBitmapEdge: state.maxPdfBitmapEdge, cacheGet, renderPage: (page, requestedScale) => renderPageToCanvas(page, requestedScale, { reason: 'continuous-prewarm' }), isCurrent: stillCurrent, canvas: baseCanvas, context: baseCtx, pageLayer: $('continuousBasePages'), activatePageLayer: false, configureCanvasCssSize }); if (!result || !stillCurrent()) return false; state.cachedContinuousPageLayout = result.layout; return true; }
function scheduleContinuousLayerBackfill(pages, requestedScale) { const key = continuousLayerFillKey, layer = $('continuousBasePages'), layout = state.cachedContinuousPageLayout; setTimeout(async () => { for (const page of pages) { const box = continuousRenderer.pageBoxForPage(layout, page), child = continuousRenderer.continuousLayerPageElement(layer, page); if (!box || child?.dataset?.rendered === 'true') continue; const entry = cacheGet(page, requestedScale) || await renderPageToCanvas(page, requestedScale, { reason: 'continuous-background' }); if (key !== continuousLayerFillKey || !state.pdf || !state.cachedContinuousPageLayout) return; continuousRenderer.replaceContinuousLayerPage({ layer, entry: { ...entry, page }, pageBox: box }); await new Promise(resolve => setTimeout(resolve, 0)); } }, 0); } async function continuousShellLayout(pages, entries) { const renderedPages = new Set(entries.map(entry => entry.page)); const pageInfos = await Promise.all(pages.filter(page => !renderedPages.has(page)).map(page => state.pdf.getPageInfo(page))); return continuousRenderer.buildContinuousShellLayout({ pages, entries, pageInfos }); }
const PALETTE = [
  '#b6ff3c', '#4cd6ff', '#ff9b3c', '#ff5bd6',
  '#ffd93c', '#9b7bff', '#3cffb6', '#ffb13c',
  '#7cff7c', '#5b8cff', '#ff7ba8', '#3ce8ff',
];

// ------- DOM -------
const $ = (id) => document.getElementById(id);
const stage = $('stage');
const viewport = $('viewport');
const baseCanvas = $('baseCanvas');
const pdfDetailCanvas = $('pdfDetailCanvas');
const drawCanvas = $('drawCanvas');
const drawSvg = $('drawSvg');
const baseCtx = baseCanvas.getContext('2d');
const drawCtx = drawCanvas.getContext('2d');
const empty = $('empty');
const statusEl = $('status');
const draftPromptEl = $('draftPrompt');
const measList = $('measList'), pathDockRoot = $('pathDockRoot');
const toolTip = $('toolTip'), contextMenu = $('contextMenu');
const rotationPill = $('rotationPill'), rotationInput = $('rotationInput');
const measurementLabelsToggle = $('measurementLabelsToggle');
const undoButton = $('undoButton'), redoButton = $('redoButton');
const exportWrap = $('exportWrap');

const selection = window.TakeoffSelectionController.createSelectionController({ state, matches: sidebarController.measurementIdMatches, setMeasurements: (measurements, selectionState) => stateStore.setMeasurements(state, measurements, selectionState), endRotateMode, canDeleteMeasurement: measurementLock.canEdit });
const marqueeSelection = window.TakeoffMarqueeController.createMarqueeController({ state, hitTesting: window.TakeoffHitTesting, screenToImage, measurementsForSelection: measurementsOnCurrentPage, selection, stage, renderList, redraw, drawSvg, svgNode, overlayPageSize }); const pointerMarquee = window.TakeoffMarqueePointerController.createPointerMarqueeController({ state, screenToImage, lengthLabelNavigationTarget, isPointInBox, findNearestVertex, findLabelHit, findNearestMeasurement, findTransformResizeHandleHit, clearActiveFitMode, endRotateMode, marqueeSelection });
const exportButton = $('exportButton');
const exportXlsxButton = $('exportXlsx');
const exportCsvButton = $('exportCsv');
const VIEWPORT_BOUND_MARGIN = 96;
const SNAP_ANCHOR_SCREEN_TOLERANCE = 12, SNAP_CENTERLINE_SCREEN_TOLERANCE = 8;
const copySummaryButton = $('copySummary'), snapToggle = $('snapToPaths');
const pathTemplateHome = window.TakeoffPathTemplateView.createPathTemplateHome({ root: $('pathTemplatesHome'), state, pathTemplates: window.TakeoffPathTemplates, store: pathTemplateStore, renderer: window.TakeoffPathStyleRenderer }); let sidebarPathGroupsById = new Map();
const pathDock = window.TakeoffPathDock.createPathDockController({ root: pathDockRoot, state, pathTemplates: window.TakeoffPathTemplates, renderer: window.TakeoffPathStyleRenderer, maxVisiblePathCount: 6, visible: () => !!(state.baseW && state.mode === 'measure'), applyTemplateState: window.TakeoffPathTemplateView.applyTemplateState, save: () => pathTemplateStore.save(state), renderTemplateHome: () => pathTemplateHome.render() });
const homeTabs = Array.from(document.querySelectorAll('[data-home-tab]')), homePanels = Array.from(document.querySelectorAll('[data-home-panel]')), homeTemplateCount = $('homeTemplateCount'), mergePathsFeatureEnabled = () => contextMenuController.mergePathsFeatureEnabled?.() === true;
function updateHomeTemplateCount() { if (homeTemplateCount) homeTemplateCount.textContent = String(Array.isArray(state.pathTemplates) ? state.pathTemplates.length : 0).padStart(2, '0'); }
function setHomeTab(tabName) { homeTabs.forEach((tab) => { const active = tab.dataset.homeTab === tabName; tab.classList.toggle('active', active); tab.setAttribute('aria-selected', active ? 'true' : 'false'); }); homePanels.forEach((panel) => { const active = panel.dataset.homePanel === tabName; panel.classList.toggle('active', active); panel.hidden = !active; if (active) panel.focus({ preventScroll: true }); }); }
homeTabs.forEach((tab) => tab.addEventListener('click', () => setHomeTab(tab.dataset.homeTab))); document.querySelector('.home-main')?.addEventListener('wheel', (event) => { const panel = homePanels.find((item) => !item.hidden); if (!panel || panel.scrollHeight <= panel.clientHeight) return; const before = panel.scrollTop; panel.scrollTop += event.deltaY; if (panel.scrollTop !== before) event.preventDefault(); }, { passive: false }); homePanels.forEach((panel) => panel.addEventListener('keydown', (event) => { const steps = { PageDown: panel.clientHeight * 0.8, PageUp: panel.clientHeight * -0.8, ArrowDown: 48, ArrowUp: -48 }; const delta = steps[event.key]; if (!delta || panel.scrollHeight <= panel.clientHeight) return; const before = panel.scrollTop; panel.scrollTop += delta; if (panel.scrollTop !== before) event.preventDefault(); }));
$('pathTemplatesHome')?.addEventListener('click', () => queueMicrotask(updateHomeTemplateCount)); updateHomeTemplateCount();

const pdfDetailTile = window.TakeoffPdfDetailTile.createPdfDetailTileController({
  state, stage, viewport, detailCanvas: pdfDetailCanvas, logger: performanceLogger, desiredPdfRenderScale, desiredPdfDetailTileScale,
});
function activeRenderEngine() {
  if (state.pdf?.engine) return state.pdf.engine;
  if (state.imageBitmap) return 'image';
  return 'pdfjs';
}
function updatePerformanceLogContext(patch = {}) {
  performanceLogger.setContext({
    fileName: state.pdfFileName || documentStore.activeDocumentName(state) || null,
    page: state.baseW ? currentPage() : null,
    pageCount: state.pdfPages || (state.baseW ? totalPages() : 0),
    renderEngine: activeRenderEngine(),
    continuousScrollMode: !!state.continuousScrollMode,
    ...patch,
  });
}
updatePerformanceLogContext();

function setDocumentLoaded(loaded) { document.body.classList.toggle('no-document', !loaded); }

function snapshotActiveDocument(nameOverride = null) { return documentStore.createDocumentSnapshot(state, nameOverride); }

function saveActiveDocument(nameOverride = null) {
  const doc = documentStore.saveDocumentSnapshot(state, nameOverride);
  if (!doc) return;
  renderDocumentTabs();
  takeoffSession.persist(state);
}

function createHistorySnapshot() { return window.TakeoffHistory.createHistorySnapshot(state); }

function recordHistory(before, label = 'Edit') {
  if (!window.TakeoffHistory.recordHistory(state, before, label)) return false;
  updateHistoryButtons();
  saveActiveDocument();
  return true;
}

function applyHistorySnapshot(snapshot) {
  window.TakeoffHistory.applyHistorySnapshot(state, snapshot, currentPage());
  closeContextMenu();
  updateScaleLabel();
  updatePageLabel();
  updateRotationPill();
  renderList();
  redraw();
  saveActiveDocument();
  scheduleContinuousEligibilityCheck({ status: true, render: true, fit: false });
}

function undoHistory() {
  const entry = state.undoStack.pop();
  if (!entry) return false;
  state.redoStack.push(entry);
  applyHistorySnapshot(entry.before);
  updateHistoryButtons();
  showStatus(`Undid ${entry.label}`);
  return true;
}

function redoHistory() {
  const entry = state.redoStack.pop();
  if (!entry) return false;
  state.undoStack.push(entry);
  applyHistorySnapshot(entry.after);
  updateHistoryButtons();
  showStatus(`Redid ${entry.label}`);
  return true;
}

function clearHistory() { window.TakeoffHistory.clearHistory(state); updateHistoryButtons(); }

function updateHistoryButtons() { undoButton.disabled = state.undoStack.length === 0; redoButton.disabled = state.redoStack.length === 0; }
function updateMeasurementLabelsButton() { const visible = state.measurementLabelsVisible !== false, label = visible ? 'Hide measurement labels' : 'Show measurement labels'; measurementLabelsToggle.setAttribute('aria-pressed', visible ? 'true' : 'false'); measurementLabelsToggle.setAttribute('aria-label', label); measurementLabelsToggle.title = label; }

function renderDocumentTabs() {
  const tabs = $('docTabs');
  tabs.replaceChildren();
  for (const doc of state.documents) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `doc-tab${doc.id === state.activeDocId ? ' active' : ''}`;
    button.role = 'tab';
    button.title = doc.name;
    const title = document.createElement('span');
    title.className = 'doc-tab-title';
    title.textContent = doc.name;
    button.appendChild(title);
    button.setAttribute('aria-selected', doc.id === state.activeDocId ? 'true' : 'false');
    button.addEventListener('click', () => switchDocument(doc.id));
    tabs.appendChild(button);
  }
}

async function switchDocument(id) {
  if (id === state.activeDocId) return;
  saveActiveDocument();
  const doc = state.documents.find(d => d.id === id);
  if (!doc) return;
  await restoreDocument(doc);
}

function renderImageToBaseCanvas(image) {
  return documentAdapters.renderImageBitmapToCanvas({
    image,
    maxBitmapEdge: state.maxImageBitmapEdge,
    baseCanvas,
    baseCtx,
    configureCanvasCssSize,
    configureDrawCanvas,
  });
}

async function restoreDocument(doc) {
  stateStore.restoreDocumentState(state, doc);
  updateHistoryButtons();
  updateMeasurementLabelsButton();
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === state.sidebarTab));
  $('totalHeading').textContent = state.sidebarTab === 'all' ? 'Grand Total' : state.sidebarTab === 'categories' ? 'Categories Total' : 'This Page Total';
  updatePerformanceLogContext();
  if (state.pdf) {
    await renderPdfPage({ fit: false, resetInteraction: false });
  } else if (state.imageBitmap) {
    Object.assign(state, renderImageToBaseCanvas(state.imageBitmap));
    pdfDetailTile.clear();
    onPageReady({ fit: false, resetInteraction: false });
    applyTransform();
  }
  renderDocumentTabs();
}

tooltipController.createTooltipController({
  tooltipEl: toolTip,
  buttons: document.querySelectorAll('[data-tooltip]'),
  railEl: $('leftRail'),
});

window.addEventListener('resize', () => {
  requestAnimationFrame(refitActiveView);
});

// ------- Helpers -------
function setMode(m, opts = {}) {
  // Don't overwrite prevMode when entering pan via Space
  if (!opts.transient) state.prevMode = m === 'pan' ? state.prevMode : m;
  state.mode = m;
  toolModeController?.syncActiveButtons();
  stage.classList.toggle('selection', m === 'selection');
  stage.classList.toggle('pan', m === 'pan');
  stage.classList.toggle('erase', m === 'erase');
  if ((m !== 'measure' && m !== 'calibrate' && !opts.transient) || measurementWorkflows.shouldCancelDraftOnModeChange({ nextMode: m, inProgress: state.inProgress, freehandDraft: state.freehandDraft, circleArcDraft: state.circleArcDraft, transient: opts.transient })) {
    state.inProgress = null; state.freehandDraft = null; state.circleArcDraft = null; state.snapFeedback = null;
  }
  if (m !== 'selection') { selection.clear(); state.marqueeSelection = null; endRotateMode(); }
  redrawActivePreview(); pathDock.render();
  updateDraftPrompt();
  updateStatus();
}

function syncPageScaleAndMode(page, opts = {}) { stateStore.syncCurrentPageScale(state, page); if (!state.pxPerInch && !opts.preserveMode) setMode('pan'); }

function updateStatus() {
  if (state.baseW || state.onboardingStatusSeen) {
    statusEl.classList.remove('show');
    return;
  }
  statusEl.textContent = '';
  statusEl.classList.remove('show');
}
function markOnboardingStatusSeen() {
  if (!state.onboardingStatusSeen) {
    state.onboardingStatusSeen = true; try { localStorage.setItem(ONBOARDING_STATUS_KEY, '1'); } catch (_) { /* ignore */ }
  }
}
function showStatus(text, ms = 1800, opts = {}) {
  if (state.baseW && !opts.force) {
    statusEl.classList.remove('show');
    return;
  }
  statusEl.textContent = text;
  statusEl.classList.add('show');
  clearTimeout(showStatus._t);
  if (ms) showStatus._t = setTimeout(() => updateStatus(), ms);
}

function closeContextMenu() { contextMenu.classList.remove('show'); state.contextTarget = null; }
function activePathForNewRun(draft = null) { return draft?.activePath || window.TakeoffPathTemplates.activePathForState(state); }

function openContextMenu(clientX, clientY, measurementId = null, target = null) {
  if (measurementId != null) selection.selectForContextMenu(measurementId);
  state.contextTarget = target;
  const selectedMeasurement = measurementById(state.selectedId), targetedMeasurement = measurementId != null ? measurementById(measurementId) : null;
  const canActOnRun = !!selectedMeasurement, selectedLocked = measurementLock.isLocked(selectedMeasurement), targetLocked = measurementLock.isLocked(targetedMeasurement);
  const addButton = contextMenu.querySelector('[data-action="add-anchor"]'), removeButton = contextMenu.querySelector('[data-action="remove-anchor"]');
  const canEditAnchors = !!(targetedMeasurement && !targetLocked && !isMixedMeasurement?.(targetedMeasurement) && !isCircleMeasurement(targetedMeasurement) && !isArcMeasurement(targetedMeasurement));
  const canAddAnchor = !!(canEditAnchors && target && target.kind === 'path-hit'), canRemoveAnchor = !!(canEditAnchors && target && target.kind === 'anchor-hit' && canRemoveAnchorFromTarget(target));
  addButton.disabled = !canAddAnchor;
  removeButton.disabled = !canRemoveAnchor;
  for (const action of ['cut', 'copy', 'rotate']) contextMenu.querySelector(`[data-action="${action}"]`).disabled = !canActOnRun || (action !== 'copy' && selectedLocked);
  contextMenu.querySelector('[data-action="paste"]').disabled = !state.copiedMeasurement;
  contextMenuController.applyConversionMenuState({ contextMenu, measurement: targetedMeasurement, measurementModel: window.TakeoffMeasurements, measurementCommands, target, measurements: state.measurements, selectedIds: selection.currentIds() });
  contextMenuController.applyVisibilityMenuState({ contextMenu, measurement: targetedMeasurement, state, stateStore });
  contextMenuController.applyLockMenuState({ contextMenu, measurement: targetedMeasurement });
  contextMenuController.applyAreaMenuState({ contextMenu, measurement: targetedMeasurement, measurementModel: window.TakeoffMeasurements });
  contextMenu.classList.add('show');
  contextMenuController.positionContextMenu({ contextMenu, clientX, clientY, viewportWidth: window.innerWidth, viewportHeight: window.innerHeight });
}

function applyTransform() {
  constrainViewportPan();
  viewport.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
  $('zoomLabel').innerHTML = `<strong>${Math.round(state.zoom * 100)}%</strong>`;
  updateRotationPill();
  updateDraftPrompt();
  if (usesPdfDetailTile()) pdfDetailTile.schedule({ reason: 'viewport-transform' }); else pdfDetailTile.clear();
}

function usesPdfDetailTile() { return !!state.pdf; }

function desiredPdfRenderScale() {
  const renderBounds = state.continuousScrollMode && state.continuousPageLayout ? continuousRenderer.pageRenderBounds(state.continuousPageLayout) : { width: state.baseW, height: state.baseH };
  return pdfPageCache.desiredRenderScale({
    hasPdf: !!state.pdf,
    zoom: state.zoom,
    devicePixelRatio: window.devicePixelRatio || 1,
    minRenderScale: state.minPdfRenderScale,
    maxRenderScale: state.maxPdfRenderScale,
    maxBitmapEdge: state.maxPdfBitmapEdge,
    baseWidth: renderBounds.width,
    baseHeight: renderBounds.height,
  });
}

function desiredPdfDetailTileScale() { return state.pdf && usesPdfDetailTile() ? Math.min(state.maxPdfDetailTileScale || 40, Math.max(state.minPdfRenderScale, state.zoom * Math.min(window.devicePixelRatio || 1, 2))) : null; }

function configureCanvasCssSize(canvas, cssW, cssH) {
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
}

function configureViewportCssSize(cssW, cssH) {
  viewport.style.width = `${cssW}px`;
  viewport.style.height = `${cssH}px`;
}

function configureDrawCanvas() {
  if (!state.baseW || !state.baseH) return 1;
  configureViewportCssSize(state.baseW, state.baseH);
  drawCanvas.width = 1;
  drawCanvas.height = 1;
  configureCanvasCssSize(drawCanvas, state.baseW, state.baseH);
  drawSvg.setAttribute('width', state.baseW);
  drawSvg.setAttribute('height', state.baseH);
  drawSvg.setAttribute('viewBox', `0 0 ${state.baseW} ${state.baseH}`);
  configureCanvasCssSize(drawSvg, state.baseW, state.baseH);
  return 1;
}

function overlayScreenScale() {
  return Math.min(1.55, Math.max(0.38, Math.pow(Math.max(state.zoom, 0.05), 0.42)));
}

function overlayPageSize(screenPx) {
  return (screenPx * overlayScreenScale()) / Math.max(state.zoom, 0.05);
}

function screenToImage(clientX, clientY) {
  const stageRect = stage.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();
  return viewerModel.screenToImagePoint({
    clientX,
    clientY,
    stageRect,
    viewportRect,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    baseWidth: state.baseW,
    baseHeight: state.baseH,
  });
}

function imageToScreen(x, y) {
  const stageRect = stage.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();
  return viewerModel.imageToScreenPoint({ x, y }, {
    stageRect,
    viewportRect,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    baseWidth: state.baseW,
    baseHeight: state.baseH,
  });
}

const {
  distancePx,
  polylineLengthPx,
  flattenSegments,
  cubicLengthPx,
  normalizeDegrees,
  pointsBounds,
  constrainDeltaToRect,
  translatePoints,
  rotatedFramePoint,
  translateSegments,
} = window.TakeoffGeometry;

const { isCurveMeasurement, isMixedMeasurement, isCircleMeasurement, isArcMeasurement, measurementLengthPx, measurementDisplayPoints, closedMeasurementPoints, isClosedMeasurement, measurementAreaPx, measurementAreaCenter, buildFreehandSegments, updateCurveAnchors, measurementBounds } = window.TakeoffMeasurements;
const measurementCommands = window.TakeoffMeasurementCommands;
const viewerModel = window.TakeoffViewer;
const pdfPageCache = window.TakeoffPdfPageCache;
const inputController = window.TakeoffInputController;
const sidebarModel = window.TakeoffSidebar;
const performanceController = window.TakeoffPerformanceController.createPerformanceController({ logger: performanceLogger, state, stage, viewerModel, desiredPdfRenderScale, desiredPdfDetailTileScale, cacheSet, cacheHasUsable, renderPdfPage, renderPdfDetailTile: options => pdfDetailTile.renderNow(options), usesPdfDetailTile, showStatus });

function scaleForPage(page) { return state.pageScales[page] || (page === currentPage() ? state.pxPerInch : null); }
function pxToInches(px, page = currentPage()) { return unitModel.pxToInches(px, scaleForPage(page)); } function formatLen(inches) { return unitModel.formatLengthInUnit(inches, state.unit); } function formatAreaLabel(squareInches) { return `${unitModel.formatAreaInUnit(squareInches, state.unit)} ${unitModel.areaUnitLabel(state.unit)}`; }
function areaOverlayForMeasurement(m) { if (!m?.area?.enabled) return {}; const areaPx = measurementAreaPx(m); if (areaPx == null) return {}; const pxPerInch = scaleForPage(m.page); return { areaLabel: pxPerInch ? formatAreaLabel(areaPx / (pxPerInch * pxPerInch)) : 'no scale', areaCenter: measurementAreaCenter(m), areaPoints: closedMeasurementPoints(m) }; }
const lengthEditController = window.TakeoffLengthEditController.createLengthEditController({
  state, sidebarController, scaleForPage, formatLength: formatLen, unitLabel: () => unitModel.unitLabel(state.unit),
  parseLengthInUnit: value => unitModel.parseLengthInUnit(value, state.unit),
  resizeMeasurementToLength: (measurement, options) => measurementCommands.resizeMeasurementToLength(measurement, options),
  isCircleMeasurement,
  createHistorySnapshot, recordHistory, renderList, redraw, showStatus, syncSidebarSelection,
  finishPointerDrag, clearActiveFitMode, setSelectionMode: () => setMode('selection'), endRotateMode,
});
const circleArcTool = window.TakeoffCircleArcTool.createTool({ state, measurementCommands, measurementWorkflows, continuousMeasurements, palette: PALETTE, currentPage, scaleForPage, pxToInches, formatLen, parseLengthInUnit: value => unitModel.parseLengthInUnit(value, state.unit), sanitizeDimensionInput: value => window.TakeoffDecimalInput.sanitizePositiveDecimalInput(value), unitLabel: () => unitModel.unitLabel(state.unit), formatArea: squareInches => unitModel.formatAreaInUnit(squareInches, state.unit), areaUnitLabel: () => unitModel.areaUnitLabel(state.unit), activePathForNewRun, allocateRunName: () => stateStore.allocateRunName(state), allocateMeasurementPanelOrder: () => stateStore.allocateMeasurementPanelOrder(state), createHistorySnapshot, recordHistory, renderList, redraw, showStatus, focusMeasurementName, placementPointInfo, setContinuousCurrentPage, snapPointOnPage, drawCircle, drawArc, drawEndpointAnchors, setMeasurements: (measurements, selectionState) => stateStore.setMeasurements(state, measurements, selectionState) });
const lineDimensionInput = window.TakeoffLineDimensionInput.createController({ state, scaleForPage, parseLengthInUnit: value => unitModel.parseLengthInUnit(value, state.unit), sanitizeDimensionInput: value => window.TakeoffDecimalInput.sanitizePositiveDecimalInput(value), unitLabel: () => unitModel.unitLabel(state.unit), cursorPoint: getLineDirectionCursor, finishMeasurement, redraw, showStatus });

function updateDraftPrompt() {
  const model = circleArcTool.draftPromptModel(state.drawMode) || lineDimensionInput.promptModel();
  if (!model || !state.baseW || !state.cursorImg) { draftPromptEl.hidden = true; return; }
  const screen = imageToScreen(state.cursorImg.x, state.cursorImg.y), stageRect = stage.getBoundingClientRect();
  const w = 280, h = model.metricText ? 76 : 56;
  draftPromptEl.style.left = `${Math.max(8, Math.min(stageRect.width - w - 8, screen.x + 18))}px`;
  draftPromptEl.style.top = `${Math.max(8, Math.min(stageRect.height - h - 8, screen.y + 18))}px`;
  draftPromptEl.querySelector('.draft-prompt-title').textContent = model.title;
  draftPromptEl.querySelector('.draft-prompt-step').textContent = model.step;
  draftPromptEl.querySelector('.draft-prompt-metric').textContent = model.metricText;
  draftPromptEl.hidden = false;
}

function constrainDeltaToPage(bounds, dx, dy, page = currentPage()) {
  const size = continuousMeasurements.pageSize(state, page);
  return constrainDeltaToRect(bounds, dx, dy, size.width, size.height);
}

function constrainGeometryToPage(points, segments = null, page = currentPage()) {
  const displayPoints = segments ? flattenSegments(segments, 18) : points;
  const bounds = pointsBounds(displayPoints);
  const constrained = constrainDeltaToPage(bounds, 0, 0, page);
  if (!constrained.dx && !constrained.dy) return { points, segments };
  return {
    points: translatePoints(points, constrained.dx, constrained.dy),
    segments: segments ? translateSegments(segments, constrained.dx, constrained.dy) : null,
  };
}

function setContinuousCurrentPage(page) {
  if (!continuousMeasurements.isActive(state) || !page || page === state.pdfPage) return;
  state.pdfPage = page; stateStore.syncCurrentPageScale(state, page);
  updatePageLabel(); updateScaleLabel(); renderList();
}

function localPointForMeasurement(m, point = state.cursorImg) { return continuousMeasurements.localPointForMeasurement(state, m, point); }

function drawingPointInfo(point, page = null) {
  const info = continuousMeasurements.pagePointInfo(state, point, page);
  if (info?.page) setContinuousCurrentPage(info.page);
  return info;
}

function snapTolerances(excludeMeasurementIds = []) { return { anchorTolerance: SNAP_ANCHOR_SCREEN_TOLERANCE / state.zoom, centerlineTolerance: SNAP_CENTERLINE_SCREEN_TOLERANCE / state.zoom, excludeMeasurementIds }; }
function measurementsForSnap(page) { return visibleMeasurementsForPathCategories().filter(m => (m.page || 1) === (page || currentPage())); }
function syncSnapCursorClass() { stage.classList.toggle('snapped-cursor', pointerWorkflow.shouldShowSnappedCursor(state)); }
function setSnapFeedback(page, snap) { state.snapFeedback = snap?.point ? { ...snap, point: continuousMeasurements.stackPointForPage(state, page, snap.point) } : null; syncSnapCursorClass(); return snap; }
function snapPointOnPage(page, point, excludeMeasurementIds = []) { const resolved = pointerWorkflow.resolveSnapPoint({ enabled: state.snapToPaths, point, findSnapTarget: p => window.TakeoffHitTesting.findSnapTarget(measurementsForSnap(page), p, snapTolerances(excludeMeasurementIds)) }); setSnapFeedback(page, resolved.snap); return resolved; }
function activeSelfClosingDraft(page) { const draft = state.freehandDraft || (state.inProgress?.type === 'measure' ? state.inProgress : null); return draft && (draft.page || currentPage()) === (page || currentPage()) ? draft : null; }
function continuationSourceMeasurement(draft) { const id = draft?.continuation?.measurementId; return id == null ? null : state.measurements.find(m => sidebarController.measurementIdMatches(m.id, id)) || null; }
function selfClosingDraftPointCount(draft) { const endpoint = draft?.continuation?.endpoint || 'end'; return pointerWorkflow.selfSnapPointCount({ measurement: continuationSourceMeasurement(draft), draft, endpoint }); }
function resolveDraftSelfClosingSnap(page, point) { const draft = activeSelfClosingDraft(page), endpoint = draft?.continuation?.endpoint || 'end'; return pointerWorkflow.resolveEndpointSelfSnap({ enabled: state.snapToPaths, endpoint, point, measurement: continuationSourceMeasurement(draft), draft, tolerance: SNAP_ANCHOR_SCREEN_TOLERANCE / state.zoom }); }
function resolveMeasurementSelfClosingSnap(measurement, endpoint, point) { return pointerWorkflow.resolveEndpointSelfSnap({ enabled: state.snapToPaths, endpoint, point, measurement, tolerance: SNAP_ANCHOR_SCREEN_TOLERANCE / state.zoom }); }
function updatePointerSnapPreview(rawStackPoint, shiftKey = false) { const result = pointerWorkflow.resolvePointerSnapPreview({ state, rawStackPoint, shiftKey, placementPointInfo, stackPointForPage: (page, point) => continuousMeasurements.stackPointForPage(state, page, point) }); if (result.cursorImg) state.cursorImg = result.cursorImg; syncSnapCursorClass(); return result.changed; }
function placementPointInfo(stackPoint, { page = null, previous = null, shiftKey = false, excludeMeasurementIds = [] } = {}) {
  const info = drawingPointInfo(stackPoint, page);
  if (!info) return null;
  const angled = previous && (shiftKey || state.polarLock) ? snapAngle(previous, info.point, info.page, shiftKey) : info.point;
  const selfSnap = resolveDraftSelfClosingSnap(info.page, angled); if (selfSnap) { setSnapFeedback(info.page, selfSnap.snap); return { ...info, point: selfSnap.point, snap: selfSnap.snap }; }
  const resolved = snapPointOnPage(info.page, angled, excludeMeasurementIds);
  return { ...info, point: resolved.point, snap: resolved.snap };
}
function recordDraftEndpointSnap(draft, endpoint, snap) { if (!draft || (endpoint !== 'start' && endpoint !== 'end')) return; draft.snapConnections = draft.snapConnections || {}; if (snap?.selfClosing && snap.endpoint) { draft.selfClosedEndpoint = { endpoint, targetEndpoint: snap.endpoint }; delete draft.snapConnections[endpoint]; return; } if (draft.selfClosedEndpoint?.endpoint === endpoint) delete draft.selfClosedEndpoint; if (snap?.kind === 'anchor' && snap.endpoint) draft.snapConnections[endpoint] = { targetId: snap.measurementId, targetEndpoint: snap.endpoint }; else delete draft.snapConnections[endpoint]; }
function applyDraftSnapConnections(measurement, draft) {
  for (const endpoint of ['start', 'end']) { const connection = draft?.snapConnections?.[endpoint]; if (connection) measurementCommands.setEndpointSnapConnection(measurement, endpoint, connection); }
  if (draft?.selfClosedEndpoint) measurementCommands.setEndpointSnapConnection(measurement, draft.selfClosedEndpoint.endpoint, { targetId: measurement.id, targetEndpoint: draft.selfClosedEndpoint.targetEndpoint });
}
function updateEndpointSnapConnection(measurement, endpoint, snap) {
  if (!endpoint) return;
  if (snap?.kind === 'anchor' && snap.endpoint) measurementCommands.setEndpointSnapConnection(measurement, endpoint, snap);
  else measurementCommands.clearEndpointSnapConnection(measurement, endpoint);
}

function createRotationFrame(m) {
  const bounds = measurementBounds(m);
  if (!bounds) return null;
  const pad = overlayPageSize(12);
  return {
    x: bounds.x - pad,
    y: bounds.y - pad,
    width: Math.max(bounds.width + pad * 2, overlayPageSize(36)),
    height: Math.max(bounds.height + pad * 2, overlayPageSize(36)),
    cx: bounds.cx,
    cy: bounds.cy,
    angle: normalizeDegrees(m.rotationAngle || 0),
  };
}

function getRotationFrame(m) {
  if (!m) return null;
  if (!m.rotationFrame) m.rotationFrame = createRotationFrame(m);
  return m.rotationFrame;
}

function fitToView(fitMode = 'page') {
  const rect = stage.getBoundingClientRect();
  if (!state.baseW || !state.baseH) return;
  state.activeFitMode = fitMode;
  const transform = state.continuousScrollMode && state.continuousPageLayout
    ? continuousRenderer.fitTransformForPage({ layout: state.continuousPageLayout, page: state.pdfPage, stageWidth: rect.width, stageHeight: rect.height, fitMode })
    : viewerModel.computeFitViewTransform({ stageWidth: rect.width, stageHeight: rect.height, baseWidth: state.baseW, baseHeight: state.baseH, fitMode });
  if (!transform) return;
  state.zoom = transform.zoom;
  state.panX = transform.panX;
  state.panY = transform.panY;
  applyTransform();
}

function clearActiveFitMode() {
  state.activeFitMode = null;
}

function refitActiveView() {
  if (!state.activeFitMode || !state.baseW || !state.baseH) return;
  fitToView(state.activeFitMode);
  redrawActivePreview();
  performanceController.schedulePdfRerenderForZoom();
}

// ------- File loading -------
$('fileInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  await loadFile(file);
  e.target.value = '';
});
$('uploadButton').addEventListener('click', () => {
  $('fileInput').click();
});
$('emptyUploadButton').addEventListener('click', () => {
  $('fileInput').click();
});
undoButton.addEventListener('click', undoHistory);
redoButton.addEventListener('click', redoHistory);
measurementLabelsToggle.addEventListener('click', () => {
  state.measurementLabelsVisible = state.measurementLabelsVisible === false;
  updateMeasurementLabelsButton();
  redrawActivePreview();
  saveActiveDocument();
});
stage.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});
stage.addEventListener('drop', async (e) => {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  await loadFile(file);
});

async function loadFile(file) {
  if (!file) return;
  const fileInfo = documentLoader.describeDocumentFile(file);
  if (!fileInfo.supported) {
    showStatus('Unsupported file. Use a PDF or image.');
    return;
  }
  const previousDocId = state.activeDocId;
  saveActiveDocument();
  const docId = Date.now();
  state.activeDocId = docId;
  try {
    resetDocState();
    if (fileInfo.kind === 'pdf') {
      const buf = await file.arrayBuffer();
      const pdfDoc = await pdfEngine.createPdfEngineDocument({ data: buf, pdfjsLib });
      Object.assign(state, documentAdapters.createPdfDocumentState(
        pdfDoc
      ));
      state.pdfSourceData = buf.slice(0); state.sourceBytes = state.pdfSourceData;
      state.pdfFileName = fileInfo.displayName || file.name || 'Untitled';
      updatePerformanceLogContext({ renderEngine: pdfDoc.engine || 'unknown' });
      await renderPdfPage();
      showStatus(`Loaded ${fileInfo.displayName}`);
    } else {
      const buf = await file.arrayBuffer(); state.sourceBytes = buf.slice(0);
      const img = await createImageBitmap(new Blob([buf]));
      Object.assign(state, renderImageToBaseCanvas(img));
      state.pdfFileName = fileInfo.displayName || file.name || 'Untitled';
      updatePerformanceLogContext({ renderEngine: 'image' });
      onPageReady();
      showStatus(`Loaded ${fileInfo.displayName}`);
    }
    saveActiveDocument(fileInfo.displayName || 'Untitled');
  } catch (err) {
    console.error('Failed to load file', err);
    state.documents = state.documents.filter(d => d.id !== docId);
    state.activeDocId = previousDocId;
    if (previousDocId) {
      const previousDoc = state.documents.find(d => d.id === previousDocId);
      if (previousDoc) await restoreDocument(previousDoc);
    }
    renderDocumentTabs();
    showStatus('Could not load that file. Try another PDF or image.');
  }
}

function resetDocState() {
  setDocumentLoaded(false);
  continuousRenderer.clearContinuousPageLayer($('continuousBasePages'), baseCanvas);
  invalidateContinuousPrewarm();
  pdfDetailTile.clear();
  empty.style.display = 'flex';
  stateStore.resetDocumentState(state);
  updateHistoryButtons();
  updateMeasurementLabelsButton();
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'page'));
  $('totalHeading').textContent = 'This Page Total';
  updateScaleLabel();
  updatePageLabel(); pathDock.render();
}

function cacheGet(p, minRenderScale = 0) {
  return pdfPageCache.getCachedPage(state.pageCache, p, minRenderScale);
}
function cacheHasUsable(p, minRenderScale = 0) {
  return pdfPageCache.hasUsableCachedPage(state.pageCache, p, minRenderScale);
}
function cacheSet(p, entry) {
  return pdfPageCache.setCachedPage(state.pageCache, p, entry, {
    maxEntries: state.MAX_CACHE,
    currentPage: state.pdfPage,
  });
}

async function renderPageToCanvas(pageNum, requestedScale = state.minPdfRenderScale, options = {}) {
  updatePerformanceLogContext({ renderEngine: state.pdf?.engine || 'unknown' });
  return performanceController.renderPageToCanvas(pageNum, requestedScale, options);
}

function blitToBase(entry, { preserveContinuousLayer = false } = {}) {
  const layer = $('continuousBasePages');
  if (preserveContinuousLayer && layer) { layer.hidden = true; baseCanvas.style.display = 'block'; }
  else { continuousRenderer.clearContinuousPageLayer(layer, baseCanvas); invalidateContinuousPrewarm(); }
  pdfDetailTile.clear();
  if (baseCanvas.dataset) baseCanvas.dataset.pdfEngine = entry.engine || '';
  baseCanvas.width = entry.canvas.width;
  baseCanvas.height = entry.canvas.height;
  configureCanvasCssSize(baseCanvas, entry.cssWidth, entry.cssHeight);
  state.baseW = entry.cssWidth;
  state.baseH = entry.cssHeight;
  state.continuousPageLayout = null;
  updatePerformanceLogContext({ renderEngine: entry.engine || state.pdf?.engine || 'unknown' });
  configureDrawCanvas();
  baseCtx.drawImage(entry.canvas, 0, 0);
}

async function renderContinuousPdfPage({ fit = true, resetInteraction = true, minRenderScale = desiredPdfRenderScale(), shouldApply = () => true, reason = 'continuous-render' } = {}) {
  pdfDetailTile.clear();
  const cachedLayer = $('continuousBasePages'), pages = continuousGroupPages(continuousEligibility());
  const baseScale = usesPdfDetailTile() ? pdfDetailTile.baseRenderScale(minRenderScale) : minRenderScale;
  if (cachedContinuousLayerMatches(pages, cachedLayer)) {
    cachedLayer.hidden = false; baseCanvas.width = 1; baseCanvas.height = 1; baseCanvas.style.display = 'none';
    configureCanvasCssSize(baseCanvas, state.cachedContinuousPageLayout.width, state.cachedContinuousPageLayout.height);
    state.baseW = state.cachedContinuousPageLayout.width; state.baseH = state.cachedContinuousPageLayout.height; state.continuousPageLayout = state.cachedContinuousPageLayout;
    configureDrawCanvas(); onPageReady({ fit, resetInteraction });
    if (usesPdfDetailTile()) await pdfDetailTile.renderNow({ reason: `${reason}-detail` });
    scheduleContinuousLayerBackfill(pages, baseScale);
    return true;
  }
  continuousPrewarmController.invalidate(); continuousLayerFillKey += 1;
  state.navToken++; const token = state.navToken;
  const p = state.pdfPage, current = cacheGet(p, baseScale) || await renderPageToCanvas(p, baseScale, { reason });
  if (token !== state.navToken || !shouldApply()) return false;
  const entries = pages.map(page => { const entry = page === p ? current : cacheGet(page, baseScale); return entry ? { ...entry, page } : null; }).filter(Boolean);
  const layout = await continuousShellLayout(pages, entries);
  continuousRenderer.paintContinuousPageShells({ layer: cachedLayer, canvas: baseCanvas, context: baseCtx, entries, layout, activate: true });
  configureCanvasCssSize(baseCanvas, layout.width, layout.height);
  state.baseW = layout.width; state.baseH = layout.height; state.continuousPageLayout = layout;
  state.cachedContinuousPageLayout = layout;
  configureDrawCanvas(); onPageReady({ fit, resetInteraction });
  if (usesPdfDetailTile()) await pdfDetailTile.renderNow({ reason: `${reason}-detail` });
  scheduleContinuousLayerBackfill(pages, baseScale);
  return true;
}

async function renderPdfPage({ fit = true, resetInteraction = true, minRenderScale = desiredPdfRenderScale(), shouldApply = () => true, preRender = true, reason = 'page-render', preserveContinuousLayer = false } = {}) {
  const eligibility = continuousEligibility();
  if (state.continuousScrollMode && eligibility.eligible) {
    return renderContinuousPdfPage({ fit, resetInteraction, minRenderScale, shouldApply, reason });
  }
  if (state.continuousScrollMode || state.continuousPageLayout) {
    const result = applyContinuousEligibilityExit(eligibility); if (result.exited) showStatus(result.reason, 2800, { force: true });
  }
  state.continuousPageLayout = null;
  state.navToken++;
  const myToken = state.navToken;
  const p = state.pdfPage;
  const baseScale = usesPdfDetailTile() ? pdfDetailTile.baseRenderScale(minRenderScale) : minRenderScale;

  let cached = cacheGet(p, baseScale);
  if (cached) {
    if (!shouldApply()) return false;
    blitToBase(cached, { preserveContinuousLayer });
    onPageReady({ fit, resetInteraction });
    if (usesPdfDetailTile()) await pdfDetailTile.renderNow({ reason: `${reason}-detail` });
    if (preRender) schedulePreRender();
    performanceLogger.recordRender({
      phase: 'cache-hit',
      reason,
      page: p,
      scale: cached.renderScale,
      engine: cached.engine || state.pdf.engine || 'unknown',
    });
    return true;
  }
  cached = await renderPageToCanvas(p, baseScale, { reason });
  if (myToken !== state.navToken || !shouldApply()) {
    performanceLogger.recordRender({
      phase: 'stale',
      reason,
      page: p,
      scale: cached.renderScale,
      engine: cached.engine || state.pdf.engine || 'unknown',
    });
    return false;
  }
  blitToBase(cached, { preserveContinuousLayer });
  onPageReady({ fit, resetInteraction });
  if (usesPdfDetailTile()) await pdfDetailTile.renderNow({ reason: `${reason}-detail` });
  if (preRender) schedulePreRender();
  return true;
}

function schedulePreRender() {
  if (!state.pdf) return;
  const targetScale = usesPdfDetailTile() ? pdfDetailTile.baseRenderScale(desiredPdfRenderScale()) : desiredPdfRenderScale();
  state.preRenderQueue = pdfPageCache.planPreRenderPages({
    currentPage: state.pdfPage,
    pageCount: state.pdfPages,
    cache: state.pageCache,
    targetScale,
    maxPages: state.maxPreRenderPages,
  });
  runPreRender();
}

async function runPreRender() {
  if (state.preRenderRunning) return;
  state.preRenderRunning = true;
  try {
    while (state.preRenderQueue.length > 0 && state.pdf) {
      const n = state.preRenderQueue.shift();
      const targetScale = usesPdfDetailTile() ? pdfDetailTile.baseRenderScale(desiredPdfRenderScale()) : desiredPdfRenderScale();
      if (cacheHasUsable(n, targetScale)) continue;
      try { await renderPageToCanvas(n, targetScale, { reason: 'pre-render' }); } catch (_) { /* ignore */ }
      // Yield to keep UI responsive
      await new Promise(r => setTimeout(r, 0));
    }
  } finally {
    state.preRenderRunning = false;
  }
}

function onPageReady({ fit = true, resetInteraction = true } = {}) {
  markOnboardingStatusSeen();
  setDocumentLoaded(true);
  empty.style.display = 'none';
  if (resetInteraction) state.inProgress = null;
  syncPageScaleAndMode(currentPage(), { preserveMode: !resetInteraction });
  $('prevPage').disabled = currentPage() <= 1; $('nextPage').disabled = currentPage() >= totalPages();
  updatePageLabel(); updateScaleLabel(); renderList();
  if (fit) {
    fitToView(state.continuousScrollMode ? 'width' : 'page');
    if (state.continuousScrollMode) { focusContinuousPage(); applyTransform(); }
  }
  redrawActivePreview();
  updatePerformanceLogContext();
  updateStatus(); pathDock.render();
}
async function goToPage(n) {
  if (!state.pdf || n < 1 || n > state.pdfPages || n === state.pdfPage) return;
  const wasContinuous = state.continuousScrollMode;
  state.pdfPage = n;
  if (state.continuousScrollMode && state.continuousPageLayout) {
    if (continuousRenderer.pageBoxForPage(state.continuousPageLayout, n)) { syncPageScaleAndMode(n); focusContinuousPage(n); applyTransform(); updatePageLabel(); updateScaleLabel(); renderList(); saveActiveDocument();
      return;
    }
  }
  syncPageScaleAndMode(n); const eligibility = continuousEligibility(n);
  state.continuousScrollMode = eligibility.eligible && wasContinuous;
  if (!eligibility.eligible) state.continuousPageLayout = null;
  await renderPdfPage();
}

$('prevPage').addEventListener('click', () => goToPage(state.pdfPage - 1));
$('nextPage').addEventListener('click', () => goToPage(state.pdfPage + 1));
$('continuousScrollToggle').addEventListener('click', async () => {
  const eligibility = continuousEligibility();
  if (!eligibility.eligible) {
    const model = updateContinuousScrollControl(eligibility);
    showStatus(model.title, 2200, { force: true });
    return;
  }
  const wasContinuous = state.continuousScrollMode;
  if (wasContinuous) syncContinuousPageFromView();
  const anchor = captureViewportAnchor(state.pdfPage);
  state.continuousScrollAutoEnable = false;
  state.continuousScrollMode = !state.continuousScrollMode;
  const model = updateContinuousScrollControl(eligibility);
  updatePerformanceLogContext();
  await renderPdfPage({ fit: false, resetInteraction: false, preserveContinuousLayer: wasContinuous });
  restoreViewportAnchor(anchor);
  applyTransform();
  redrawActivePreview();
  saveActiveDocument();
  showStatus(model.active ? 'Continuous scroll on.' : 'Continuous scroll off.', 1400, { force: true });
});

// ------- Tool buttons -------
$('btn-selection').addEventListener('click', () => setMode('selection'));
$('btn-calibrate').addEventListener('click', () => setMode('calibrate'));
$('btn-pan').addEventListener('click', () => setMode('pan'));
$('btn-erase').addEventListener('click', () => setMode('erase'));
function closeFitMenu() {
  $('fitMenuToggle').setAttribute('aria-expanded', 'false');
  $('fitMenuToggle').querySelector('path').setAttribute('d', 'M4.5 3 7.5 6 4.5 9');
  $('fitMenu').classList.remove('show');
}
function positionFitMenu() {
  const button = $('fitSplit');
  const menu = $('fitMenu');
  const rect = button.getBoundingClientRect();
  const menuWidth = 124;
  const menuHeight = 108;
  const left = Math.max(6, Math.min(window.innerWidth - menuWidth - 6, rect.right + 8));
  const top = Math.max(6, Math.min(window.innerHeight - menuHeight - 6, rect.top + rect.height / 2 - menuHeight / 2));
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}
toolModeController = window.TakeoffToolModeMenu.createToolModeController({ state, measurementWorkflows, setMode, redraw, closeFitMenu });
toolModeController.bind();

// ------- Zoom buttons -------
$('zoomIn').addEventListener('click', (e) => { e.stopPropagation(); zoomAt(stageCenter(), 1.25, 'button'); });
$('zoomOut').addEventListener('click', (e) => { e.stopPropagation(); zoomAt(stageCenter(), 0.8, 'button'); });
function syncSnapToggle() { snapToggle.setAttribute('aria-pressed', state.snapToPaths ? 'true' : 'false'); snapToggle.classList.remove('active'); window.TakeoffSession.syncPolarToggle($('polarLock'), !!state.polarLock); } function toggleSnapToPaths() { state.snapToPaths = !state.snapToPaths; state.snapFeedback = null; syncSnapToggle(); redrawActivePreview(); } function stopStageToolPointer(e) { e.stopPropagation(); }
snapToggle.addEventListener('pointerdown', stopStageToolPointer); snapToggle.addEventListener('mousedown', stopStageToolPointer); snapToggle.addEventListener('click', (e) => { e.stopPropagation(); toggleSnapToPaths(); });
$('polarLock')?.addEventListener('pointerdown', stopStageToolPointer); $('polarLock')?.addEventListener('mousedown', stopStageToolPointer); $('polarLock')?.addEventListener('click', (e) => { e.stopPropagation(); state.polarLock = !state.polarLock; window.TakeoffSession.syncPolarToggle($('polarLock'), state.polarLock); redrawActivePreview(); });
syncSnapToggle();
$('zoomFit').addEventListener('click', (e) => {
  e.stopPropagation();
  fitToView('page');
});
$('fitMenuToggle').addEventListener('click', (e) => {
  e.stopPropagation();
  const open = !$('fitMenu').classList.contains('show');
  toolModeController?.closeAll();
  $('fitMenuToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  $('fitMenuToggle').querySelector('path').setAttribute('d', open ? 'M7.5 3 4.5 6 7.5 9' : 'M4.5 3 7.5 6 4.5 9');
  $('fitMenu').classList.toggle('show', open);
  if (open) positionFitMenu();
});
document.querySelectorAll('.fit-menu-option').forEach(option => {
  option.addEventListener('click', (e) => {
    e.stopPropagation();
    fitToView(option.dataset.fit);
    closeFitMenu();
  });
});
function stageCenter() { const r = stage.getBoundingClientRect(); return { clientX: r.left + r.width/2, clientY: r.top + r.height/2 }; }
function zoomAt(pt, factor, source = 'unknown') {
  clearActiveFitMode();
  const rect = stage.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();
  const zoomTrace = performanceController.beforeZoom(pt);
  const transform = viewerModel.zoomAtPoint({
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    stageRect: rect,
    viewportRect,
    point: pt,
    factor,
    baseWidth: state.baseW,
    baseHeight: state.baseH,
  });
  state.zoom = transform.zoom;
  state.panX = transform.panX;
  state.panY = transform.panY;
  if (state.inProgress) {
    state.suppressPointUntil = performance.now() + 320;
  }
  state.cursorImg = transform.cursorImg;
  performanceController.afterZoom(zoomTrace, { source, factor, point: pt });
  applyTransform();
  redrawActivePreview();
  performanceController.schedulePdfRerenderForZoom();
}

function shouldSuppressPointPlacement(e) {
  return pointerController.shouldSuppressPointPlacement({
    button: e.button,
    detail: e.detail,
    now: performance.now(),
    suppressPointUntil: state.suppressPointUntil,
  });
}
function shouldIgnoreStagePointerTarget(target) { return typeof pointerController?.shouldIgnoreStagePointerTarget === 'function' ? pointerController.shouldIgnoreStagePointerTarget(target) : false; }
// ------- Wheel: Ctrl+wheel = zoom, plain wheel = scroll (deltaX horizontal, deltaY vertical) -------
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    const factor = e.deltaY < 0 ? 1.12 : 1/1.12;
    zoomAt({ clientX: e.clientX, clientY: e.clientY }, factor, 'wheel');
  } else {
    clearActiveFitMode();
    const before = performanceController.beforeScroll();
    // Browsers translate Shift+wheel into deltaX on many systems; respect both axes.
    state.panX -= e.deltaX;
    state.panY -= e.deltaY;
    applyTransform();
    syncContinuousPageFromView();
    redrawActivePreview();
    performanceController.afterScroll(before, { source: 'wheel', deltaX: e.deltaX, deltaY: e.deltaY });
  }
}, { passive: false });

// ------- Mouse interactions -------
document.addEventListener('pointerdown', (e) => {
  lengthEditController.blurActiveInlineInput(e.target);
}, true);

stage.addEventListener('contextmenu', (e) => {
  if (!state.baseW) return;
  e.preventDefault();
  const p = screenToImage(e.clientX, e.clientY);
  state.cursorImg = p;
  const labelHit = findLabelHit(p);
  const anchorHit = findNearestAnchor(p, 10 / state.zoom);
  const pathHit = anchorHit ? null : findNearestPathPoint(p, 10 / state.zoom);
  const { hitId, target } = pointerWorkflow.buildContextMenuHit({ labelHit, anchorHit, pathHit });
  openContextMenu(e.clientX, e.clientY, hitId, target);
  renderList();
  redraw();
});

stage.addEventListener('pointerdown', (e) => {
  if (!state.baseW || shouldIgnoreStagePointerTarget(e.target)) return;
  pointerMarquee.pointerDown(e);
});
stage.addEventListener('mousedown', (e) => {
  if (shouldIgnoreStagePointerTarget(e.target)) return;
  if (!state.baseW) return;
  if (e.button !== 2) closeContextMenu();
  if (e.button !== 0 && e.button !== 1) return; if (state.marqueeSelection) { e.preventDefault(); return; }
  const labelNavTarget = e.button === 0 ? lengthLabelNavigationTarget(e.target) : null; if (labelNavTarget) { navigateLengthLabelToSidebar(labelNavTarget); e.preventDefault(); e.stopPropagation(); return; }
  const p = screenToImage(e.clientX, e.clientY);
  state.cursorImg = p;
  state.shiftHeld = e.shiftKey;
  const resizeHandleHit = e.button === 0 && state.rotateModeId ? findTransformResizeHandleHit(p) : null;
  if (resizeHandleHit) { const m = state.measurements.find(x => x.id === resizeHandleHit.measurementId), frame = getRotationFrame(m); if (frame && measurementLock.canEdit(m)) { clearActiveFitMode(); state.transformResizeDrag = pointerWorkflow.createTransformResizeDrag({ measurement: m, frame, handle: resizeHandleHit.handle, pointer: localPointForMeasurement(m, p), historyBefore: createHistorySnapshot() }); stage.classList.add('dragging'); e.preventDefault(); return; } }
  if (e.button === 0 && state.rotateModeId && isPointInBox(p, state.rotationHandleHitbox)) {
    const m = state.measurements.find(x => x.id === state.rotateModeId);
    const frame = getRotationFrame(m);
    if (frame && measurementLock.canEdit(m)) {
      clearActiveFitMode();
      state.rotationDrag = pointerWorkflow.createRotationDrag({
        measurement: m,
        frame,
        pointer: localPointForMeasurement(m, p),
        historyBefore: createHistorySnapshot(),
      });
      state.rotationInputVisible = true;
      stage.classList.add('dragging');
      e.preventDefault();
      return;
    }
  }
  if (pointerController.shouldStartPan({ button: e.button, mode: state.mode })) {
    state.isPanning = true;
    state.panStart = pointerController.createPanStart({
      clientX: e.clientX,
      clientY: e.clientY,
      panX: state.panX,
      panY: state.panY,
    });
    stage.classList.add('dragging');
    e.preventDefault();
    return;
  }
  if (e.button !== 0) return;
  const labelHit = state.mode === 'selection' ? null : findLabelHit(p);
  if (labelHit && state.mode !== 'erase') {
    clearActiveFitMode();
    selection.selectSingle(labelHit.measurementId);
    state.dragLabel = { measurementId: labelHit.measurementId, historyBefore: createHistorySnapshot() };
    stage.classList.add('dragging');
    renderList();
    redraw();
    e.preventDefault();
    return;
  }

  if (state.mode === 'selection') {
    const handleSelectionHit = (id, opts = {}) => { clearActiveFitMode(); const action = selection.selectFromClick(id, opts.editHandle ? { editHandle: true } : e); if (action !== 'preserve') { renderList(); redraw(); } if ((e.shiftKey || e.altKey) && !opts.editHandle) { e.preventDefault(); return true; } return false; };
    // Vertex hit first — clicking a node selects its run AND starts drag
    const v = findNearestVertex(p, 10 / state.zoom);
    if (v) {
      if (handleSelectionHit(v.measurementId, { editHandle: v.kind === 'curve-control' })) return;
      const m = state.measurements.find(x => x.id === v.measurementId), endpoint = measurementCommands.continuationEndpointRole(m, v), breaksAreaClosure = !!(endpoint && m?.area?.enabled && isClosedMeasurement?.(m));
      if (!measurementLock.canEdit(m)) { renderList(); redraw(); return; }
      state.dragVertex = { ...v, historyBefore: createHistorySnapshot(), breaksAreaClosure, suppressSelfCloseSnap: breaksAreaClosure };
      stage.classList.add('dragging');
      renderList();
      redraw();
      return;
    }
    const selectedLabelHit = findLabelHit(p);
    if (selectedLabelHit) {
      if (handleSelectionHit(selectedLabelHit.measurementId)) return;
      state.dragLabel = { measurementId: selectedLabelHit.measurementId, historyBefore: createHistorySnapshot() };
      stage.classList.add('dragging');
      renderList();
      redraw();
      e.preventDefault();
      return;
    }
    const hitId = findNearestMeasurement(p, 8 / state.zoom);
    if (hitId !== state.rotateModeId) endRotateMode();
    if (hitId != null) {
      if (handleSelectionHit(hitId)) return;
      const m = state.measurements.find(x => x.id === hitId);
      if (measurementLock.canEdit(m)) {
        const selectedDragMeasurements = selection.isSelected(hitId) ? [m, ...measurementLock.editableMeasurements(selection.currentIds().map(measurementById)).filter(x => !sidebarController.measurementIdMatches(x.id, hitId) && (x.page || 1) === (m.page || 1))] : [];
        state.dragMeasurement = selectedDragMeasurements.length > 1 ? pointerWorkflow.createMeasurementGroupDrag({ measurements: selectedDragMeasurements, pointer: localPointForMeasurement(m, p), historyBefore: createHistorySnapshot() }) : pointerWorkflow.createMeasurementDrag({
          measurement: m,
          pointer: localPointForMeasurement(m, p),
          historyBefore: createHistorySnapshot(),
          bounds: measurementBounds(m),
        });
        stage.classList.add('dragging');
      }
    } else {
      clearActiveFitMode();
      marqueeSelection.start({ point: p, clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey, altKey: e.altKey });
      e.preventDefault();
    }
    renderList();
    redraw();
    return;
  } else if (state.mode === 'calibrate') {
    clearActiveFitMode();
    if (shouldSuppressPointPlacement(e)) {
      redraw(getEffectiveCursor());
      return;
    }
    const rawInfo = drawingPointInfo(p);
    if (!rawInfo) return;
    if (state.inProgress && rawInfo.page !== state.inProgress.page) { showStatus('Finish calibration on the same page.', 2200); redraw(); return; }
    const previous = state.inProgress?.points?.[state.inProgress.points.length - 1] || null;
    const drawInfo = placementPointInfo(p, { page: state.inProgress?.page || rawInfo.page, previous, shiftKey: e.shiftKey });
    setContinuousCurrentPage(drawInfo.page);
    if (!state.inProgress) {
      state.inProgress = { type: 'calib', page: drawInfo.page, points: [drawInfo.point] };
    } else {
      state.inProgress = pointerWorkflow.appendPointToDraft({ inProgress: state.inProgress, point: drawInfo.point });
      openCalibModal();
    }
    redraw();
  } else if (state.mode === 'measure') {
    clearActiveFitMode();
    if (shouldSuppressPointPlacement(e)) {
      redraw(getEffectiveCursor());
      return;
    }
    const activeDrawMode = measurementWorkflows.resolveActiveMeasureDrawMode({
      rememberedDrawMode: state.drawMode,
      altKey: e.altKey,
      inProgress: state.inProgress,
      freehandDraft: state.freehandDraft,
      circleArcDraft: state.circleArcDraft,
    });
    if (circleArcTool.isDrawMode(activeDrawMode)) { circleArcTool.handleMeasureClick(p, activeDrawMode); updateDraftPrompt(); e.preventDefault(); return; }
    if (measurementWorkflows.isCountDrawMode?.(activeDrawMode)) {
      const drawInfo = placementPointInfo(p, {});
      if (!drawInfo) return;
      const historyBefore = createHistorySnapshot();
      const id = Date.now();
      const measurement = measurementCommands.createCountMeasurement({ id, point: drawInfo.point, existingMeasurements: state.measurements, palette: PALETTE, page: drawInfo.page, activePath: activePathForNewRun(), name: stateStore.allocateRunName(state), panelOrder: stateStore.allocateMeasurementPanelOrder(state) });
      if (!measurement) return;
      const result = measurementWorkflows.appendMeasurementResult({ measurements: state.measurements, measurement, selectedId: state.selectedId, selectAppended: true });
      stateStore.setMeasurements(state, result.measurements, { selectedId: result.selectedId });
      recordHistory(historyBefore, 'count'); renderList(); redraw(); return;
    }
    if (activeDrawMode === 'freehand') {
      const draft = state.freehandDraft;
      const excludeMeasurementIds = draft?.continuation?.measurementId ? [draft.continuation.measurementId] : [];
      const drawInfo = placementPointInfo(p, { page: draft?.page || null, excludeMeasurementIds });
      if (!drawInfo) return;
      if (draft) {
        measurementWorkflows.applyFreehandDraftClick({ draft, point: drawInfo.point, distancePx });
        const raw = draft.rawPoints || []; draft.previewSegments = raw.length > 2 ? buildFreehandSegments(raw, 8) : [];
        recordDraftEndpointSnap(draft, draft.continuation?.endpoint || 'end', drawInfo.snap); if (drawInfo.snap?.selfClosing && selfClosingDraftPointCount(draft) >= 4) { finishFreehandMeasurement(); e.preventDefault(); return; }
        redraw();
        e.preventDefault();
        return;
      }
      state.inProgress = null;
      state.freehandDraft = { page: drawInfo.page, rawPoints: [drawInfo.point], anchorPoints: [drawInfo.point], previewSegments: [], snapConnections: {}, activePath: activePathForNewRun() };
      recordDraftEndpointSnap(state.freehandDraft, 'start', drawInfo.snap);
      redraw();
      e.preventDefault();
      return;
    }
    const previous = state.inProgress?.points?.[state.inProgress.points.length - 1] || null;
    const excludeMeasurementIds = state.inProgress?.continuation?.measurementId ? [state.inProgress.continuation.measurementId] : [];
    const drawInfo = placementPointInfo(p, { page: state.inProgress?.page || null, previous, shiftKey: e.shiftKey, excludeMeasurementIds });
    if (!drawInfo) return;
    if (!state.inProgress) {
      state.inProgress = { type: 'measure', page: drawInfo.page, points: [drawInfo.point], snapConnections: {}, activePath: activePathForNewRun(), drawMode: activeDrawMode };
      recordDraftEndpointSnap(state.inProgress, 'start', drawInfo.snap);
    } else {
      const closingArea = measurementWorkflows.isAreaDrawMode?.(state.inProgress.drawMode || state.drawMode) && state.inProgress.points.length >= 3 && window.TakeoffSession.nearFirstPoint(state.inProgress.points, drawInfo.point, 10 / state.zoom);
      state.inProgress = pointerWorkflow.appendPointToDraft({
        inProgress: state.inProgress,
        point: closingArea ? state.inProgress.points[0] : drawInfo.point,
      });
      recordDraftEndpointSnap(state.inProgress, state.inProgress.continuation?.endpoint || 'end', drawInfo.snap); if (closingArea || (drawInfo.snap?.selfClosing && selfClosingDraftPointCount(state.inProgress) >= 4)) { finishMeasurement(); return; }
    }
    redraw();
  } else if (state.mode === 'erase') {
    const hitId = findNearestMeasurement(p, 8 / state.zoom);
    if (hitId != null) {
      const historyBefore = createHistorySnapshot();
      if (deleteMeasurementFromState(hitId)) {
        recordHistory(historyBefore, 'run deletion');
        renderList();
        redraw();
      }
    }
  }
});

stage.addEventListener('mousemove', (e) => {
  if (pointerController.shouldFinishPointerDragOnMove(state, e.buttons)) {
    finishPointerDrag();
  }
  if (state.isPanning) {
    clearActiveFitMode();
    const nextPan = pointerController.nextPanFromPointer({
      clientX: e.clientX,
      clientY: e.clientY,
      panStart: state.panStart,
    });
    state.panX = nextPan.panX;
    state.panY = nextPan.panY;
    applyTransform();
    syncContinuousPageFromView();
    return;
  }
  if (!state.baseW) return;
  const rawCursorImg = screenToImage(e.clientX, e.clientY);
  state.cursorImg = rawCursorImg; state.shiftHeld = e.shiftKey;
  const snapPreviewChanged = updatePointerSnapPreview(rawCursorImg, e.shiftKey);
  updateCursorHud();
  updateDraftPrompt();

  if (state.marqueeSelection) { marqueeSelection.update(e); return; }
  if (snapPreviewChanged && !state.inProgress && !state.freehandDraft) redraw();

  if (state.freehandDraft && state.mode === 'measure') {
    const raw = state.freehandDraft.rawPoints;
    const previewPointRaw = continuousMeasurements.localPointForPage(state, state.freehandDraft.page, state.cursorImg), excludeMeasurementIds = state.freehandDraft.continuation?.measurementId ? [state.freehandDraft.continuation.measurementId] : [];
    const previewResolved = pointerWorkflow.resolveDraftPreviewPointSnap({ enabled: state.snapToPaths, point: previewPointRaw, draft: state.freehandDraft, tolerance: SNAP_ANCHOR_SCREEN_TOLERANCE / state.zoom, snapPoint: point => snapPointOnPage(state.freehandDraft.page, point, excludeMeasurementIds) });
    const previewPoint = previewResolved.point || previewPointRaw; if (previewResolved.snap?.selfClosing) setSnapFeedback(state.freehandDraft.page, previewResolved.snap);
    if (previewPoint && (!raw.length || distancePx(raw[raw.length - 1], previewPoint) > 0)) {
      const previewRaw = [...raw, previewPoint];
      state.freehandDraft.previewSegments = previewRaw.length > 2 ? buildFreehandSegments(previewRaw, 8) : [];
      redraw();
    }
    const last = raw[raw.length - 1];
    if (!last || distancePx(last, previewPoint) >= Math.max(1.5, 2.5 / state.zoom)) {
      raw.push({ ...previewPoint });
      state.freehandDraft.previewSegments = raw.length > 2 ? buildFreehandSegments(raw, 8) : [];
      redraw();
    }
    return;
  }

  if (circleArcTool.updatePreviewFromCursor()) { updateDraftPrompt(); return; }
  if (state.rotateModeId) {
    state.rotationInputVisible = true;
    updateRotationPill();
  }

  if (state.rotationDrag) {
    updateRotationDrag(e.clientX, e.clientY, e.shiftKey);
    return;
  }
  if (state.transformResizeDrag) { updateTransformResizeDrag(e.clientX, e.clientY); return; }

  if (state.dragVertex) {
    const m = state.measurements.find(x => x.id === state.dragVertex.measurementId);
    if (m) {
      const endpoint = measurementCommands.continuationEndpointRole(m, state.dragVertex);
      const pointerPoint = localPointForMeasurement(m);
      if (state.dragVertex.breaksAreaClosure) measurementCommands.breakAreaClosureForEndpointMove(m, endpoint);
      const selfSnap = state.dragVertex.suppressSelfCloseSnap ? null : resolveMeasurementSelfClosingSnap(m, endpoint, pointerPoint);
      const resolved = selfSnap || snapPointOnPage(m.page, pointerPoint, [m.id]);
      if (selfSnap) setSnapFeedback(m.page, selfSnap.snap);
      applyVertexDrag(m, state.dragVertex, resolved.point);
      updateEndpointSnapConnection(m, endpoint, resolved.snap);
      recomputeMeasurementLength(m);
      renderList();
      redraw();
    }
    return;
  }

  if (state.dragMeasurement) {
    const m = state.measurements.find(x => x.id === state.dragMeasurement.measurementId);
    if (m) {
      const result = pointerWorkflow.applyMeasurementDrag({
        measurement: m,
        drag: state.dragMeasurement,
        cursor: localPointForMeasurement(m),
        constrainDelta: (bounds, dx, dy) => constrainDeltaToPage(bounds, dx, dy, m.page),
        snapDelta: ({ dx, dy, originalPoints, originalSegments }) => state.snapToPaths
          ? window.TakeoffHitTesting.findTranslatedMeasurementSnap({ ...m, points: originalPoints, segments: originalSegments }, measurementsForSnap(m.page), dx, dy, snapTolerances([m.id]))
          : null,
      });
      const movedMeasurements = result.movedIds?.length ? result.movedIds.map(measurementById).filter(Boolean) : [m];
      setSnapFeedback(m.page, result.snap);
      for (const moved of movedMeasurements) {
        const wasSelfClosed = isClosedMeasurement?.(moved); measurementCommands.clearEndpointSnapConnections(moved); if (isCurveMeasurement(moved)) updateCurveAnchors(moved); recomputeMeasurementLength(moved);
        if (wasSelfClosed) measurementCommands.setEndpointSnapConnection(moved, 'end', { targetId: moved.id, targetEndpoint: 'start' });
      }
      if (!result.movedIds?.length && result.snap?.kind === 'anchor' && result.snap.endpoint && result.snap.source?.endpoint) {
        measurementCommands.setEndpointSnapConnection(m, result.snap.source.endpoint, result.snap);
      }
      renderList();
      redraw();
    }
    return;
  }

  if (state.dragLabel) {
    const m = state.measurements.find(x => x.id === state.dragLabel.measurementId);
    if (m) {
      state.hoverLabelId = null;
      if (measurementCommands.updateMeasurementLabelFromPoint(m, localPointForMeasurement(m))) {
        redraw();
      }
    }
    return;
  }

  const labelHoverId = findLabelHit(state.cursorImg)?.measurementId ?? null;
  if (labelHoverId !== state.hoverLabelId) { state.hoverLabelId = labelHoverId; redraw(state.inProgress ? getEffectiveCursor() : undefined); }

  if (state.inProgress && (state.mode === 'measure' || state.mode === 'calibrate')) {
    // live preview (snapped to 45° when Shift is held)
    const preview = getEffectiveCursor();
    redraw(preview);
    updateDraftPrompt();
  }

  if (state.mode === 'erase' || state.mode === 'selection') {
    const newHover = findNearestMeasurement(state.cursorImg, 8 / state.zoom);
    if (newHover !== state.hoverId) {
      state.hoverId = newHover;
      redraw();
    }
    if (state.mode === 'selection') {
      const v = findNearestVertex(state.cursorImg, 10 / state.zoom);
      const rotateHit = state.rotateModeId && isPointInBox(state.cursorImg, state.rotationHandleHitbox), resizeHit = state.rotateModeId && findTransformResizeHandleHit(state.cursorImg);
      stage.style.cursor = rotateHit ? 'crosshair' : (resizeHit ? 'nwse-resize' : (v ? 'grab' : (newHover != null ? 'pointer' : '')));
    } else {
      stage.style.cursor = '';
    }
  }
});

function updateRotationDrag(clientX, clientY, shiftKey = false) {
  if (!state.rotationDrag) return false;
  const m = state.measurements.find(x => x.id === state.rotationDrag.measurementId);
  if (!m) return false;
  state.cursorImg = screenToImage(clientX, clientY);
  state.shiftHeld = !!shiftKey;
  pointerWorkflow.applyRotationDrag({
    measurement: m,
    drag: state.rotationDrag,
    cursor: localPointForMeasurement(m),
    shiftKey: state.shiftHeld,
    constrainGeometry: (points, segments) => constrainGeometryToPage(points, segments, m.page),
    createRotationFrame,
  });
  if (isCurveMeasurement(m)) {
    updateCurveAnchors(m);
  }
  recomputeMeasurementLength(m);
  renderList();
  redraw();
  return true;
}

function updateTransformResizeDrag(clientX, clientY) {
  if (!state.transformResizeDrag) return false; const m = state.measurements.find(x => x.id === state.transformResizeDrag.measurementId); if (!m) return false; state.cursorImg = screenToImage(clientX, clientY);
  const wasSelfClosed = isClosedMeasurement?.(m); pointerWorkflow.applyTransformResizeDrag({ measurement: m, drag: state.transformResizeDrag, cursor: localPointForMeasurement(m), constrainGeometry: (points, segments) => constrainGeometryToPage(points, segments, m.page) }); if (isCurveMeasurement(m)) updateCurveAnchors(m); measurementCommands.clearEndpointSnapConnections(m); if (wasSelfClosed) measurementCommands.setEndpointSnapConnection(m, 'end', { targetId: m.id, targetEndpoint: 'start' }); recomputeMeasurementLength(m); renderList(); redraw(); return true;
}

function finishPointerDrag() {
  if (state.marqueeSelection) { marqueeSelection.commit(); return; }
  if (state.isPanning) {
    state.isPanning = false;
    stage.classList.remove('dragging');
  }
  if (state.dragVertex) {
    recordHistory(state.dragVertex.historyBefore, 'anchor move');
    state.dragVertex = null;
    stage.classList.remove('dragging');
  }
  if (state.dragMeasurement) {
    recordHistory(state.dragMeasurement.historyBefore, 'run move');
    state.dragMeasurement = null;
    stage.classList.remove('dragging');
  }
  if (state.dragLabel) {
    recordHistory(state.dragLabel.historyBefore, 'length tag move');
    state.dragLabel = null;
    stage.classList.remove('dragging');
  }
  if (state.rotationDrag) {
    recordHistory(state.rotationDrag.historyBefore, 'run rotation');
    state.rotationDrag = null;
    state.rotationInputVisible = true;
    stage.classList.remove('dragging');
    updateRotationPill();
  }
  if (state.transformResizeDrag) { recordHistory(state.transformResizeDrag.historyBefore, 'run resize'); state.transformResizeDrag = null; state.rotationInputVisible = true; stage.classList.remove('dragging'); updateRotationPill(); }
  if (state.snapFeedback && !state.inProgress && !state.freehandDraft) { state.snapFeedback = null; redraw(); }
}

stage.addEventListener('mouseup', finishPointerDrag);
window.addEventListener('mousemove', (e) => {
  if (state.marqueeSelection) { if (e.buttons === 0) finishPointerDrag(); else marqueeSelection.update(e); return; }
  if (!state.rotationDrag && !state.transformResizeDrag) return;
  if (e.buttons === 0) {
    finishPointerDrag();
    return;
  }
  if (state.rotationDrag) updateRotationDrag(e.clientX, e.clientY, e.shiftKey); else updateTransformResizeDrag(e.clientX, e.clientY);
});
window.addEventListener('mouseup', finishPointerDrag); window.addEventListener('pointermove', (e) => { if (state.marqueeSelection && marqueeSelection.matchesPointer(e)) { if (e.buttons === 0) finishPointerDrag(); else { marqueeSelection.update(e); updateCursorHud(); } } });
window.addEventListener('pointerup', finishPointerDrag);
window.addEventListener('blur', finishPointerDrag);

stage.addEventListener('dblclick', (e) => {
  if (lengthLabelNavigationTarget(e.target)) { e.preventDefault(); e.stopPropagation(); return; }
  if (state.baseW) {
    const point = screenToImage(e.clientX, e.clientY), labelHit = findLabelHit(point);
    if (labelHit) { e.preventDefault(); e.stopPropagation(); lengthEditController.openCanvasLengthEdit(labelHit); return; }
    if (state.mode === 'selection') { const hitId = findNearestMeasurement(point, 8 / state.zoom); if (hitId != null) { e.preventDefault(); e.stopPropagation(); beginRotateMode(hitId); return; } }
  }
  if (state.mode === 'measure' && state.inProgress && state.inProgress.points.length >= 2) {
    finishMeasurement();
  }
});

function currentInputState(target = null) {
  return {
    target,
    mode: state.mode,
    prevMode: state.prevMode,
    spaceHeld: state.spaceHeld,
    selectedId: state.selectedId,
    selectedIds: state.selectedIds,
    isPanning: state.isPanning,
    inProgressPointCount: measurementWorkflows.activeMeasurePointCount({ inProgress: state.inProgress, freehandDraft: state.freehandDraft, circleArcDraft: state.circleArcDraft }),
  };
}

window.addEventListener('keydown', (e) => {
  if (pathSettingsModal?.isOpen()) {
    if (e.key === 'Escape') pathSettingsModal.close();
    e.stopPropagation();
    if (e.key === 'Escape') e.preventDefault();
    return;
  }
  if (!isTextEntryTarget(e.target) && circleArcTool.handleDimensionInputKey(e)) {
    updateDraftPrompt();
    e.preventDefault();
    return;
  }
  if (!isTextEntryTarget(e.target) && lineDimensionInput.handleKey(e)) {
    updateDraftPrompt();
    e.preventDefault();
    return;
  }
  const inputAction = inputController.describeKeyDown(e, currentInputState(e.target));
  if (!inputAction) return;
  if (inputAction.action === 'undo') {
    if (undoHistory()) e.preventDefault();
    return;
  }
  if (inputAction.action === 'redo') {
    if (redoHistory()) e.preventDefault();
    return;
  }
  if (inputAction.action === 'duplicate') { duplicateSelectedMeasurement(); e.preventDefault(); return; }
  if (inputAction.action === 'copy') { if (copySelectedMeasurement()) e.preventDefault(); return; }
  if (inputAction.action === 'cut') {
    if (cutSelectedMeasurement()) e.preventDefault();
    return;
  }
  if (inputAction.action === 'paste') {
    if (pasteCopiedMeasurement()) e.preventDefault();
    return;
  }
  if (inputAction.action === 'space-pan-start') {
    state.spaceHeld = true;
    state.prevMode = inputAction.previousMode;
    setMode('pan', { transient: true });
    e.preventDefault();
    return;
  }
  if (inputAction.action === 'space-pan-repeat') {
    if (!state.spaceHeld) state.spaceHeld = true;
    e.preventDefault();
    return;
  }
  if (inputAction.action === 'shift-down') {
    state.shiftHeld = true;
    if (inputAction.redraw) redraw(state.inProgress ? getEffectiveCursor() : undefined);
    return;
  }
  if (inputAction.action === 'escape') {
    clearActiveFitMode();
    state.inProgress = null; state.freehandDraft = null; state.circleArcDraft = null;
    toolModeController?.closeAll();
    updateDraftPrompt();
    redraw();
    return;
  }
  if (inputAction.action === 'finish-measurement') {
    if (state.circleArcDraft) circleArcTool.finishMeasurement(); else if (state.freehandDraft) finishFreehandMeasurement(); else if (state.inProgress) finishMeasurement();
    e.preventDefault(); return;
  }
  if (inputAction.action === 'delete-selection') {
    const historyBefore = createHistorySnapshot();
    if (selection.deleteSelectedMeasurements({ showStatus: showLockedDeletionStatus })) {
      recordHistory(historyBefore, 'run deletion');
      renderList(); redraw();
    }
    e.preventDefault();
    return;
  }
  if (inputAction.action === 'save-performance-log') { e.preventDefault(); performanceController.savePerformanceLog(); return; }
  if (inputAction.action === 'toggle-snap-to-paths') { toggleSnapToPaths(); e.preventDefault(); return; }
  if (inputAction.action === 'toggle-polar-lock') { state.polarLock = !state.polarLock; window.TakeoffSession.syncPolarToggle($('polarLock'), state.polarLock); redrawActivePreview(); e.preventDefault(); return; }
  if (inputAction.action === 'set-draw-mode') { if (inputAction.drawMode === 'count') $('btn-count')?.click(); else toolModeController?.setToolMode('measure', inputAction.drawMode); return; }
  if (inputAction.action === 'set-mode') {
    if (inputAction.mode === 'measure') toolModeController?.activateTool('measure');
    else setMode(inputAction.mode);
    return;
  }
  if (inputAction.action === 'set-draw-tool') {
    toolModeController?.activateTool(inputAction.tool);
    return;
  }
  if (inputAction.action === 'fit-view') fitToView();
});

function isTextEntryTarget(target) { return inputController.isTextEntryTarget(target); }

contextMenu.addEventListener('click', (e) => {
  const action = e.target.closest('button')?.dataset.action, menuTarget = state.contextTarget;
  if (!action) return;
  let handledAnchorAction = false;
  if (action === 'add-anchor') handledAnchorAction = addAnchorFromContext();
  if (action === 'remove-anchor') handledAnchorAction = removeAnchorFromContext();
  if (action === 'continue-path') handledAnchorAction = contextMenuController.beginContinuePath({ state, target: state.contextTarget, measurementCommands, isCurveMeasurement, currentPage, setMode, clearActiveFitMode, renderList, redraw, showStatus });
  if (action === 'merge-paths' && mergePathsFeatureEnabled()) handledAnchorAction = contextMenuController.mergeSnappedPaths({ state, target: state.contextTarget, measurementCommands, scaleForPage, createHistorySnapshot, setMeasurements: (measurements, selectedId) => stateStore.setMeasurements(state, measurements, { selectedId }), endRotateMode, renderList, redraw, recordHistory, showStatus, focusMeasurementName, nextMergedPathName: () => stateStore.allocateMergedPathName(state) });
  closeContextMenu();
  if (handledAnchorAction) return;
  if (action === 'cut') cutSelectedMeasurement();
  if (action === 'copy') copySelectedMeasurement();
  if (action === 'duplicate') duplicateSelectedMeasurement();
  if (action === 'paste') pasteCopiedMeasurement();
  if (action === 'rotate') beginRotateMode(state.selectedId);
  if (action === 'toggle-lock') contextMenuController.toggleSelectedMeasurementLock({ state, measurementCommands, measurementById, contextTarget: menuTarget, createHistorySnapshot, endRotateMode, renderList, redraw, recordHistory, showStatus });
  if (action === 'toggle-path-visibility') contextMenuController.toggleSelectedPathVisibility({ state, stateStore, createHistorySnapshot, endRotateMode, renderList, redraw, recordHistory, showStatus });
  if (action === 'toggle-category-visibility') contextMenuController.toggleSelectedCategoryVisibility({ state, stateStore, createHistorySnapshot, renderList, redraw, recordHistory, showStatus });
  if (action === 'toggle-area') contextMenuController.toggleSelectedArea({ state, measurementModel: window.TakeoffMeasurements, createHistorySnapshot, renderList, redraw, recordHistory, showStatus });
  if (action === 'convert-to-line' || action === 'convert-to-freehand') contextMenuController.convertSelectedMeasurement({ nextShape: action === 'convert-to-line' ? 'line' : 'freehand', state, measurementCommands, scaleForPage, createHistorySnapshot, endRotateMode, renderList, redraw, recordHistory, showStatus });
  if (action === 'unmerge-paths' && mergePathsFeatureEnabled()) unmergePathModal.open();
});

document.addEventListener('click', (e) => {
  if (!contextMenu.contains(e.target)) closeContextMenu();
});

rotationInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    commitRotationInput();
    e.preventDefault();
    e.stopPropagation();
  } else if (e.key === 'Escape') {
    updateRotationPill();
    rotationInput.blur();
    e.preventDefault();
    e.stopPropagation();
  }
});
rotationInput.addEventListener('blur', commitRotationInput);

window.addEventListener('keyup', (e) => {
  const inputAction = inputController.describeKeyUp(e, currentInputState(e.target));
  if (!inputAction) return;
  if (inputAction.action === 'space-up') {
    state.spaceHeld = false;
    if (inputAction.restoreMode) setMode(inputAction.restoreMode);
    if (inputAction.stopPanning) {
      state.isPanning = false;
      stage.classList.remove('dragging');
    }
    return;
  }
  if (inputAction.action === 'shift-up') {
    state.shiftHeld = false;
    if (inputAction.redraw) redraw(state.inProgress ? getEffectiveCursor() : undefined);
  }
});

function finishMeasurement() {
  const historyBefore = createHistorySnapshot();
  const pts = state.inProgress.points;
  const page = state.inProgress.page || currentPage();
  if (contextMenuController.finishLineContinuation({ state, points: pts, page, historyBefore, measurementCommands, scaleForPage, recordHistory, renderList, redraw, showStatus })) return;
  const id = Date.now();
  const areaMode = measurementWorkflows.isAreaDrawMode?.(state.inProgress.drawMode || state.drawMode);
  if (areaMode && pts.length < 3) return;
  const measurement = areaMode
    ? measurementCommands.createAreaMeasurement({
    id,
    points: pts.slice(),
    existingMeasurements: state.measurements,
    palette: PALETTE,
    page,
    pxPerInch: scaleForPage(page), activePath: activePathForNewRun(state.inProgress),
    name: stateStore.allocateRunName(state),
    panelOrder: stateStore.allocateMeasurementPanelOrder(state),
  })
    : measurementCommands.createLineMeasurement({
    id,
    points: pts.slice(),
    existingMeasurements: state.measurements,
    palette: PALETTE,
    page,
    pxPerInch: scaleForPage(page), activePath: activePathForNewRun(state.inProgress),
    name: stateStore.allocateRunName(state),
    panelOrder: stateStore.allocateMeasurementPanelOrder(state),
  });
  if (!measurement) { redraw(); return; }
  applyDraftSnapConnections(measurement, state.inProgress);
  const result = measurementWorkflows.appendMeasurementResult({
    measurements: state.measurements,
    measurement,
    selectedId: state.selectedId,
  });
  stateStore.setMeasurements(state, result.measurements, { selectedId: result.selectedId });
  state.inProgress = null;
  recordHistory(historyBefore, 'run creation');
  renderList();
  redraw();
  // Auto-focus the name input on the just-added run with text selected.
  // User can type to rename, hit Enter / Escape to commit, or just click the
  // canvas to start a new measurement (canvas click naturally blurs the input
  // and the default "Run N" name stays).
  focusMeasurementName(id);
}

function finishFreehandMeasurement() {
  const draft = state.freehandDraft;
  if (!draft) return;
  const historyBefore = createHistorySnapshot();
  const raw = draft.rawPoints || [];
  state.freehandDraft = null;
  const page = draft.page || currentPage();
  const id = Date.now();
  const shouldAllocateNewRun = !draft.continuation && raw.length >= 2 && polylineLengthPx(raw) >= 2;
  const measurement = measurementCommands.createFreehandMeasurement({
    id,
    rawPoints: raw,
    existingMeasurements: state.measurements,
    palette: PALETTE,
    page,
    pxPerInch: scaleForPage(page), activePath: activePathForNewRun(draft),
    constrainGeometry: (points, segments) => constrainGeometryToPage(points, segments, page),
    ...(shouldAllocateNewRun ? { name: stateStore.allocateRunName(state), panelOrder: stateStore.allocateMeasurementPanelOrder(state) } : {}),
  });
  if (contextMenuController.finishFreehandContinuation({ state, draft, measurement, page, historyBefore, measurementCommands, scaleForPage, recordHistory, renderList, redraw, showStatus })) return;
  if (!measurement) { redraw(); return; }
  applyDraftSnapConnections(measurement, draft);
  const result = measurementWorkflows.appendMeasurementResult({
    measurements: state.measurements,
    measurement,
    selectedId: state.selectedId,
    selectAppended: true,
  });
  stateStore.setMeasurements(state, result.measurements, { selectedId: result.selectedId });
  recordHistory(historyBefore, 'run creation');
  renderList();
  redraw();
  requestAnimationFrame(() => {
    const item = measList.querySelector(`.meas-item[data-meas-id="${id}"]`);
    if (item) item.scrollIntoView({ block: 'nearest' });
  });
}

function snapAngle(from, to, page = currentPage(), shiftKey = false) {
  return polarLock.snapDraftPoint(from, to, {
    polarLock: !!state.polarLock,
    shiftKey,
    pageSize: continuousMeasurements.pageSize(state, page),
  });
}

function getLineDirectionCursor() {
  if (!state.inProgress || !state.cursorImg) return state.cursorImg;
  const page = state.inProgress.page || currentPage();
  const points = state.inProgress.points || [];
  const previous = points.length ? points[points.length - 1] : null;
  const excludeMeasurementIds = state.inProgress.continuation?.measurementId ? [state.inProgress.continuation.measurementId] : [];
  const info = placementPointInfo(state.cursorImg, { page, previous, shiftKey: state.shiftHeld, excludeMeasurementIds });
  return info?.point || continuousMeasurements.localPointForPage(state, page, state.cursorImg);
}
function getEffectiveCursor() { return lineDimensionInput.effectivePreviewPoint(getLineDirectionCursor()); }

function cleanMeasurementName(value, m) {
  return measurementCommands.cleanMeasurementName(state.measurements, value, m);
}

function showLockedDeletionStatus(text) { showStatus(text, 1800, { force: true }); }
function deleteMeasurementFromState(id) { return selection.deleteMeasurement(id, measurementWorkflows.deleteMeasurementResult, { showStatus: showLockedDeletionStatus }); }

function recomputeMeasurementLength(m) {
  return measurementWorkflows.recomputeMeasurementLength(m, {
    pxPerInch: scaleForPage(m.page),
    measureLengthPx: measurementLengthPx,
    measureAreaPx: measurementAreaPx,
  });
}

function focusMeasurementName(id) { requestAnimationFrame(() => { const item = measList.querySelector(`.meas-item[data-meas-id="${id}"]`); if (!item) return; item.scrollIntoView({ block: 'nearest' }); const input = item.querySelector('input.name'); if (input && item.startNameEdit) item.startNameEdit(); }); }

function copySelectedMeasurement() {
  const selected = state.measurements.find(m => m.id === state.selectedId);
  if (!selected) {
    showStatus('Select a measurement before copying.');
    return false;
  }
  state.copiedMeasurement = measurementCommands.cloneMeasurementForClipboard(selected, state.pageScales);
  showStatus(`Copied ${selected.name}`);
  return true;
}
function duplicateSelectedMeasurement() { const selected = state.measurements.find(m => m.id === state.selectedId); if (!selected) { showStatus('Select a measurement before duplicating.', 1800, { force: true }); return false; } const historyBefore = createHistorySnapshot(); const duplicated = measurementCommands.createDuplicateMeasurement({ source: selected, id: Date.now(), existingMeasurements: state.measurements, palette: PALETTE, pageScales: state.pageScales, pxPerInch: scaleForPage(selected.page), pageSize: continuousMeasurements.pageSize(state, selected.page), constrainGeometry: (points, segments) => constrainGeometryToPage(points, segments, selected.page) }); if (!duplicated) return false; const result = measurementWorkflows.appendMeasurementResult({ measurements: state.measurements, measurement: duplicated, selectedId: state.selectedId, selectAppended: true }); stateStore.setMeasurements(state, result.measurements, { selectedId: result.selectedId }); setContinuousCurrentPage(duplicated.page); recordHistory(historyBefore, 'run duplicate'); renderList(); redraw(); showStatus(`Duplicated ${duplicated.name}`); return true; }
function cutSelectedMeasurement() {
  if (!measurementLock.canEdit(measurementById(state.selectedId))) { showStatus('Unlock this measurement before cutting.'); return false; }
  const historyBefore = createHistorySnapshot();
  if (!copySelectedMeasurement()) return false;
  deleteMeasurementFromState(state.selectedId);
  recordHistory(historyBefore, 'run cut');
  renderList();
  redraw();
  return true;
}

function pasteCopiedMeasurement(mode = null) {
  if (!state.copiedMeasurement) {
    showStatus('Copy a measurement before pasting.');
    return false;
  }
  if (!mode && shouldAskPasteMode(state.copiedMeasurement)) {
    openPasteChoice();
    return true;
  }
  const historyBefore = createHistorySnapshot();
  const source = state.copiedMeasurement;
  const pasteAt = state.pendingPaste?.cursorImg || state.cursorImg || screenToImage(stageCenter().clientX, stageCenter().clientY);
  const pastePage = continuousMeasurements.pageForStackPoint(state, pasteAt, currentPage());
  const pastePoint = continuousMeasurements.localPointForPage(state, pastePage, pasteAt);
  setContinuousCurrentPage(pastePage);
  const pasted = measurementCommands.createPastedMeasurement({
    source,
    id: Date.now(),
    existingMeasurements: state.measurements,
    palette: PALETTE,
    pasteAt: pastePoint,
    currentPage: pastePage,
    pxPerInch: scaleForPage(pastePage),
    mode,
    constrainGeometry: (points, segments) => constrainGeometryToPage(points, segments, pastePage),
  });
  if (!pasted) return false;
  const result = measurementWorkflows.appendMeasurementResult({
    measurements: state.measurements,
    measurement: pasted,
    selectedId: state.selectedId,
    selectAppended: true,
  });
  stateStore.setMeasurements(state, result.measurements, { selectedId: result.selectedId });
  recordHistory(historyBefore, 'run paste');
  renderList();
  redraw();
  showStatus(`Pasted ${pasted.name}`);
  return true;
}

function shouldAskPasteMode(source) {
  const cursor = state.pendingPaste?.cursorImg || state.cursorImg;
  const page = cursor ? continuousMeasurements.pageForStackPoint(state, cursor, currentPage()) : currentPage();
  return measurementCommands.shouldAskPasteMode(source, {
    currentPage: page,
    pxPerInch: scaleForPage(page),
  });
}

function openPasteChoice() {
  state.pendingPaste = { cursorImg: state.cursorImg ? { ...state.cursorImg } : null };
  $('pasteChoiceModal').classList.add('show');
}

function closePasteChoice() {
  state.pendingPaste = null;
  $('pasteChoiceModal').classList.remove('show');
}

function measurementsOnCurrentPage() {
  return continuousMeasurements.measurementsForView({
    state,
    measurements: visibleMeasurementsForPathCategories(),
    pageMeasurements: pageState.measurementsForCurrentPage,
  });
}

function visibleMeasurementsForPathCategories(measurements = state.measurements) { return stateStore.visibleMeasurementsForPathCategories(state, measurements); }

function isMeasurementVisibleForPathCategories(measurement) { return stateStore.isMeasurementVisibleForPathCategories(state, measurement); }

function syncSelectionWithPathCategoryVisibility() {
  selection.filterVisible({ measurementById, isVisible: isMeasurementVisibleForPathCategories });
  const hovered = state.measurements.find(measurement => measurement.id === state.hoverId);
  if (hovered && !isMeasurementVisibleForPathCategories(hovered)) state.hoverId = null;
}

function findNearestVertex(p, tol) {
  return window.TakeoffHitTesting.findNearestVertex(
    measurementsOnCurrentPage(),
    p,
    tol,
    { includeCurveControls: state.shiftHeld },
  );
}

function findNearestAnchor(p, tol) {
  return window.TakeoffHitTesting.findNearestAnchor(measurementsOnCurrentPage(), p, tol);
}

function applyVertexDrag(m, drag, point) {
  measurementCommands.applyVertexDrag(m, drag, point);
}

function canRemoveAnchorFromTarget(target) {
  if (!target || target.kind !== 'anchor-hit') return false;
  const m = state.measurements.find(x => x.id === target.measurementId);
  return measurementLock.canEdit(m) && measurementCommands.canRemoveAnchorFromMeasurement(m);
}

function addAnchorFromContext() {
  const target = state.contextTarget;
  if (!target || target.kind !== 'path-hit') return false;
  const m = state.measurements.find(x => x.id === target.measurementId);
  if (!measurementLock.canEdit(m)) return false;
  const historyBefore = createHistorySnapshot();
  const labelPoint = currentMeasurementLabelPoint(m);
  if (!measurementCommands.addAnchorToMeasurement(m, continuousMeasurements.localizeTarget(state, m, target))) return false;
  finalizeMeasurementGeometry(m, labelPoint);
  recordHistory(historyBefore, 'anchor add');
  showStatus('Anchor added');
  return true;
}

function removeAnchorFromContext() {
  const target = state.contextTarget;
  if (!target || target.kind !== 'anchor-hit' || !canRemoveAnchorFromTarget(target)) return false;
  const m = state.measurements.find(x => x.id === target.measurementId);
  if (!m) return false;
  const historyBefore = createHistorySnapshot();
  const labelPoint = currentMeasurementLabelPoint(m);
  if (!measurementCommands.removeAnchorFromMeasurement(m, target)) return false;
  finalizeMeasurementGeometry(m, labelPoint);
  recordHistory(historyBefore, 'anchor removal');
  showStatus('Anchor removed');
  return true;
}

function finalizeMeasurementGeometry(m, preservedLabelPoint = null) {
  measurementCommands.finalizeMeasurementGeometry(m, {
    pxPerInch: scaleForPage(m.page),
    preservedLabelPoint,
  });
  selection.selectSingle(m.id);
  if (state.rotateModeId === m.id) endRotateMode();
  renderList();
  redraw();
}

function currentMeasurementLabelPoint(m) { return measurementCommands.measurementLabelPoint(m); }
function findNearestPathPoint(p, tol) { return window.TakeoffHitTesting.findNearestPathPoint(measurementsOnCurrentPage(), p, tol); }
function findNearestMeasurement(p, tol) { return window.TakeoffHitTesting.findNearestMeasurement(measurementsOnCurrentPage(), p, tol); }
function findLabelHit(p) { return window.TakeoffHitTesting.findLabelHit(state.labelHitboxes, p, overlayPageSize(6)); }
function findTransformResizeHandleHit(p) { return (state.transformResizeHandleHitboxes || []).find(box => isPointInBox(p, box)) || null; }
function isPointInBox(p, box) { return window.TakeoffHitTesting.isPointInBox(p, box); }
function measurementById(id) { return state.measurements.find(measurement => sidebarController.measurementIdMatches(measurement.id, id)) || null; }
function lengthLabelNavigationTarget(target) { return target?.closest?.('[data-length-label-nav="true"]') || null; }
function revealMeasurementInSidebar(measurement) { const measurementId = measurement?.id ?? measurement; let row = sidebarController.revealMeasurementRow({ root: measList, measurementId }); if (row) return row; const fallbackTab = measurement?.page === currentPage() ? 'page' : 'all'; if (state.sidebarTab !== fallbackTab) { state.sidebarTab = fallbackTab; renderList(); row = sidebarController.revealMeasurementRow({ root: measList, measurementId }); } return row; }
function navigateLengthLabelToSidebar(navTarget) { const measurement = measurementById(navTarget?.dataset?.measurementId); if (!measurement || !isMeasurementVisibleForPathCategories(measurement)) return false; clearActiveFitMode(); endRotateMode(); setMode('selection'); selection.selectSingle(measurement.id); renderList(); revealMeasurementInSidebar(measurement); redraw(); return true; }

function beginRotateMode(id) {
  const m = state.measurements.find(x => x.id === id);
  if (!measurementLock.canEdit(m)) return false;
  m.rotationFrame = createRotationFrame(m);
  m.rotationAngle = m.rotationFrame?.angle || normalizeDegrees(m.rotationAngle || 0);
  setMode('selection');
  selection.selectSingle(id);
  state.rotateModeId = id;
  state.rotationInputVisible = true;
  renderList();
  redraw();
  return true;
}

function endRotateMode() {
  state.rotateModeId = null; state.rotationDrag = null; state.transformResizeDrag = null; state.rotationHandleHitbox = null; state.transformResizeHandleHitboxes = []; state.rotationInputVisible = false;
  rotationPill.classList.remove('show');
}

function drawRotationOverlay(m) {
  const frame = getRotationFrame(m);
  if (!frame) return;
  const { x, y, width: w, height: h, cx, cy } = frame;
  const topY = y;
  const handleGap = overlayPageSize(30);
  const handleR = overlayPageSize(7);
  const hx = cx;
  const hy = topY - handleGap;
  const g = svgNode('g', {
    'data-rotation-overlay': m.id,
    transform: frame.angle ? `rotate(${frame.angle}, ${cx}, ${cy})` : null,
  });
  drawSvg.appendChild(g);
  g.appendChild(svgNode('rect', { x, y, width: w, height: h, fill: 'none', stroke: 'rgba(182,255,60,0.9)', 'stroke-width': overlayPageSize(1.4), 'stroke-dasharray': `${overlayPageSize(6)} ${overlayPageSize(5)}` }));
  const resizeHandleSize = overlayPageSize(8), resizeHitPad = overlayPageSize(8), resizeHandles = [['nw', x, y], ['n', cx, y], ['ne', x + w, y], ['e', x + w, cy], ['se', x + w, y + h], ['s', cx, y + h], ['sw', x, y + h], ['w', x, cy]];
  for (const handle of resizeHandles) {
    const [kind, hxLocal, hyLocal] = handle, center = rotatedFramePoint(frame, hxLocal, hyLocal);
    g.appendChild(svgNode('rect', { class: 'transform-resize-handle', 'data-transform-handle': kind, x: hxLocal - resizeHandleSize / 2, y: hyLocal - resizeHandleSize / 2, width: resizeHandleSize, height: resizeHandleSize, rx: overlayPageSize(2), ry: overlayPageSize(2), fill: '#111619', stroke: '#b6ff3c', 'stroke-width': overlayPageSize(1.6) }));
    state.transformResizeHandleHitboxes.push({ measurementId: m.id, handle: kind, x: center.x - resizeHandleSize / 2 - resizeHitPad, y: center.y - resizeHandleSize / 2 - resizeHitPad, width: resizeHandleSize + resizeHitPad * 2, height: resizeHandleSize + resizeHitPad * 2, center });
  }
  g.appendChild(svgNode('line', { x1: cx, y1: topY, x2: hx, y2: hy, stroke: 'rgba(182,255,60,0.8)', 'stroke-width': overlayPageSize(1.2) }));
  g.appendChild(svgNode('circle', { cx: hx, cy: hy, r: handleR, fill: '#111619', stroke: '#b6ff3c', 'stroke-width': overlayPageSize(2) }));
  g.appendChild(svgNode('path', { d: `M ${hx - handleR * 0.45} ${hy - handleR * 0.1} A ${handleR * 0.55} ${handleR * 0.55} 0 1 1 ${hx + handleR * 0.2} ${hy + handleR * 0.45}`, fill: 'none', stroke: '#b6ff3c', 'stroke-width': overlayPageSize(1.4), 'stroke-linecap': 'round' }));
  const handleCenter = rotatedFramePoint(frame, hx, hy);
  state.rotationHandleHitbox = {
    x: handleCenter.x - handleR - overlayPageSize(8),
    y: handleCenter.y - handleR - overlayPageSize(8),
    width: (handleR + overlayPageSize(8)) * 2,
    height: (handleR + overlayPageSize(8)) * 2,
    center: handleCenter,
    shapeCenter: { x: cx, y: cy },
  };
  updateRotationPill();
}

function updateRotationPill() {
  if (!state.rotateModeId || !state.rotationHandleHitbox || !state.rotationInputVisible) {
    rotationPill.classList.remove('show');
    return;
  }
  const m = state.measurements.find(x => x.id === state.rotateModeId);
  if (!m) {
    rotationPill.classList.remove('show');
    return;
  }
  const handle = state.rotationHandleHitbox;
  const screen = imageToScreen(handle.center.x, handle.center.y);
  const centerScreen = imageToScreen(handle.shapeCenter.x, handle.shapeCenter.y);
  const rect = stage.getBoundingClientRect();
  const vecX = screen.x - centerScreen.x;
  const vecY = screen.y - centerScreen.y;
  const len = Math.hypot(vecX, vecY) || 1;
  const offset = 54;
  let left = rect.left + screen.x + (vecX / len) * offset - 32;
  let top = rect.top + screen.y + (vecY / len) * offset - 14;
  left = Math.max(4, Math.min(window.innerWidth - 68, left));
  top = Math.max(4, Math.min(window.innerHeight - 32, top));
  rotationPill.style.left = `${left}px`;
  rotationPill.style.top = `${top}px`;
  if (document.activeElement !== rotationInput) rotationInput.value = String(Math.round(normalizeDegrees(m.rotationAngle || 0)));
  rotationPill.classList.add('show');
}

function commitRotationInput() {
  const m = state.measurements.find(x => x.id === state.rotateModeId);
  if (!m) return;
  if (!measurementLock.canEdit(m)) { updateRotationPill(); return; }
  const raw = String(rotationInput.value || '').trim();
  const parsed = raw === '' ? NaN : Number(raw);
  if (!Number.isFinite(parsed)) {
    updateRotationPill();
    return;
  }
  const nextAngle = normalizeDegrees(parsed);
  const historyBefore = createHistorySnapshot();
  const frame = getRotationFrame(m);
  if (!frame) return;
  const center = { x: frame.cx, y: frame.cy };
  pointerWorkflow.applyMeasurementRotation({
    measurement: m,
    center,
    nextAngle,
    constrainGeometry: (points, segments) => constrainGeometryToPage(points, segments, m.page),
    createRotationFrame,
  });
  if (isCurveMeasurement(m)) {
    updateCurveAnchors(m);
  }
  recomputeMeasurementLength(m);
  rotationInput.blur();
  recordHistory(historyBefore, 'run rotation');
  renderList();
  redraw();
}

// ------- Calibration modal -------
const calibrationModal = calibrationController.createCalibrationModal({
  root: document,
  getElement: $,
  state,
  workflow: calibrationWorkflow,
  unitToInch: unitModel.unitToInch,
  currentPage,
  totalPages,
  parsePageRange,
  computePxPerInch,
  distancePx,
  applyScaleToPages,
  measureLengthPx: measurementLengthPx,
  createHistorySnapshot,
  recordHistory,
  updateScaleLabel: () => { updateScaleLabel(); scheduleContinuousEligibilityCheck({ status: true, render: true, fit: false }); },
  updatePageLabel,
  setMode,
  renderList,
  redraw,
  showStatus,
  alertUser: alert,
  focusLater: input => setTimeout(() => input.focus(), 30),
});
function openCalibModal() { calibrationModal.open(state.inProgress); }

$('resetScale').addEventListener('click', async () => {
  const p = currentPage();
  if (!stateStore.hasPageScale(state, p)) return;
  const affectedCount = calibrationController.countPageMeasurements(state.measurements, p);
  if (!confirm(calibrationController.resetScaleConfirmMessage({ page: p, affectedCount }))) return;
  const historyBefore = createHistorySnapshot();
  clearPageScale({ measurements: state.measurements, pageScales: state.pageScales, pageScaleReferences: state.pageScaleReferences, page: p });
  stateStore.syncCurrentPageScale(state, p);
  updateScaleLabel();
  recordHistory(historyBefore, 'scale reset');
  const exited = await exitContinuousScrollIfNeeded({ status: true, render: true, fit: false });
  if (exited) return;
  updatePageLabel(); renderList(); redraw();
  showStatus(`Page ${p} calibration cleared. Undo is available.`, 2200);
});

const pathSettingsModal = pathSettings.createPathSettingsModal({
  root: document, getElement: $, state, pathTemplates: window.TakeoffPathTemplates, renderer: window.TakeoffPathStyleRenderer,
  store: pathTemplateStore, templateHome: pathTemplateHome, currentPage, createHistorySnapshot, recordHistory,
  setMeasurements: (measurements, selectedId) => stateStore.setMeasurements(state, measurements, { selectedId }),
  syncSelectionWithPathCategoryVisibility, renderList, redraw, showStatus,
});
runDetailModalModel.bindRunDetailModal({
  root: document, sidebarRoot: measList, sidebarController, state, stateStore, measurementCommands, measurementById,
  createHistorySnapshot, recordHistory, renderList, redraw, showStatus,
});
const unmergePathModal = window.TakeoffUnmergePathModal.createUnmergePathModal({ getElement: $, state, measurementCommands, scaleForPage, createHistorySnapshot, endRotateMode, renderList, redraw, recordHistory, showStatus, setMeasurements: (measurements, selectedId) => stateStore.setMeasurements(state, measurements, { selectedId }) });

function openPathSettingsForGroup(pathGroupId, triggerElement) { pathSettingsModal.open(sidebarPathGroupsById.get(pathGroupId), triggerElement); }

// Sidebar tab switching
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    state.sidebarTab = btn.dataset.tab;
    renderList();
  });
});

function applyPathCategoryVisibility(keys, visible) {
  const categoryKeys = [...new Set((keys || []).filter(Boolean))];
  if (!categoryKeys.length) return;
  for (const key of categoryKeys) stateStore.setPathCategoryVisibility(state, key, visible);
  syncSelectionWithPathCategoryVisibility();
  renderList();
  redraw();
  saveActiveDocument();
}

sidebarController.bindCategoryVisibilityControls({
  root: measList,
  setVisibility: applyPathCategoryVisibility,
});

sidebarController.bindPathGroupSettingsControls({
  root: measList,
  openSettings: openPathSettingsForGroup,
});

// ------- Unit + clear -------
function setUnit(value) {
  state.unit = value;
  $('unitSelect').value = value;
  const active = document.querySelector(`.unit-option[data-value="${value}"]`);
  $('unitSelectButton').textContent = active ? active.textContent : value;
  document.querySelectorAll('.unit-option').forEach(option => {
    const isActive = option.dataset.value === value;
    option.classList.toggle('active', isActive);
    option.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  $('totalUnit').textContent = unitModel.unitLabel(state.unit);
  updateScaleLabel();
  renderList(); redraw();
}

function activeDocumentName() {
  return documentStore.activeDocumentName(state);
}

function exportBaseName() {
  return documentStore.exportBaseName(state);
}

function getExportRows() {
  const utils = window.TakeoffExportUtils;
  if (!utils) return [];
  return utils.buildExportRows(state.measurements, {
    unit: state.unit,
    pathCategoryVisibility: stateStore.pathCategoryVisibilityForAggregation(state),
  });
}

const exportDownloads = exportController.createDownloadHelpers({
  exportUtils: window.TakeoffExportUtils,
  documentRef: document,
  createObjectURL: URL.createObjectURL.bind(URL),
  revokeObjectURL: URL.revokeObjectURL.bind(URL),
  textEncoder: TextEncoder,
});

function updateExportButtons() {
  const disabled = state.measurements.length === 0;
  exportController.applyExportAvailability({
    exportButton,
    actionButtons: [exportXlsxButton, exportCsvButton, copySummaryButton],
    disabled,
    isOpen: exportWrap.classList.contains('open'),
  });
  if (disabled) closeExportMenu();
}

function closeExportMenu() {
  exportController.setDisclosureOpen({ wrap: exportWrap, button: exportButton, open: false });
}

function toggleExportMenu() {
  if (exportButton.disabled) return;
  exportController.setDisclosureOpen({
    wrap: exportWrap,
    button: exportButton,
    open: !exportWrap.classList.contains('open'),
  });
}

function exportExcel() {
  const rows = getExportRows();
  if (!rows.length) return;
  const bytes = window.TakeoffExportUtils.generateXlsxPackage(rows);
  exportDownloads.downloadBytes(
    bytes,
    exportController.exportFilename(exportBaseName(), 'xlsx'),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  showStatus(exportController.excelStatusMessage(rows), 2400);
}

function exportCsv() {
  const rows = getExportRows();
  if (!rows.length) return;
  exportDownloads.downloadText(
    window.TakeoffExportUtils.generateCsv(rows),
    exportController.exportFilename(exportBaseName(), 'csv'),
    'text/csv;charset=utf-8'
  );
  showStatus('CSV export downloaded.', 1800);
}

async function copyMeasurementSummary() {
  const rows = getExportRows();
  if (!rows.length) return;
  const summary = window.TakeoffExportUtils.generateSummary(rows);
  try {
    await navigator.clipboard.writeText(summary);
    showStatus('Measurement summary copied.', 1800);
  } catch (_) {
    showStatus('Clipboard copy was blocked by the browser.', 2200);
  }
}

function closeUnitMenu() {
  exportController.setDisclosureOpen({
    wrap: document.querySelector('.select-wrap'),
    button: $('unitSelectButton'),
    open: false,
  });
}

$('unitSelectButton').addEventListener('click', (e) => {
  e.stopPropagation();
  const wrap = document.querySelector('.select-wrap');
  exportController.setDisclosureOpen({
    wrap,
    button: $('unitSelectButton'),
    open: !wrap.classList.contains('open'),
  });
});

document.querySelectorAll('.unit-option').forEach(option => {
  option.addEventListener('click', (e) => {
    e.stopPropagation();
    setUnit(option.dataset.value);
    closeUnitMenu();
  });
});

exportXlsxButton.addEventListener('click', exportExcel);
exportCsvButton.addEventListener('click', exportCsv);
copySummaryButton.addEventListener('click', copyMeasurementSummary);
exportButton.addEventListener('click', (e) => {
  e.stopPropagation();
  closeUnitMenu();
  toggleExportMenu();
});

for (const button of [exportXlsxButton, exportCsvButton, copySummaryButton]) {
  button.addEventListener('click', closeExportMenu);
}

document.addEventListener('click', (e) => {
  closeUnitMenu();
  if (!exportWrap.contains(e.target)) closeExportMenu();
});
document.addEventListener('keydown', e => exportController.closeDisclosuresOnEscape({ event: e, disclosures: [
  { wrap: document.querySelector('.select-wrap'), button: $('unitSelectButton') },
  { wrap: exportWrap, button: exportButton },
] }));

$('unitSelect').addEventListener('change', (e) => {
  setUnit(e.target.value);
});
$('clearAll').addEventListener('click', () => {
  if (state.measurements.length === 0) return;
  if (!confirm('Delete all measurements?')) return;
  const historyBefore = createHistorySnapshot();
  stateStore.clearMeasurements(state);
  recordHistory(historyBefore, 'clear all');
  renderList();
  redraw();
});

$('pasteVisualSize').addEventListener('click', () => {
  pasteCopiedMeasurement('visual-size');
  closePasteChoice();
});
$('pasteRealLength').addEventListener('click', () => {
  pasteCopiedMeasurement('real-length');
  closePasteChoice();
});
$('pasteCancel').addEventListener('click', closePasteChoice);

// ------- Rendering measurements -------
const svgRenderer = window.TakeoffSvgRenderer.createMeasurementRenderer({ drawSvg, drawCtx, overlayPageSize });

function redraw(previewTo) {
  syncSnapCursorClass(); configureDrawCanvas();
  drawSvg.replaceChildren();
  state.labelHitboxes = [];
  state.rotationHandleHitbox = null;
  state.transformResizeHandleHitboxes = [];

  // existing measurements for the active view
  for (const m of measurementsOnCurrentPage()) {
    const isEraseHover = state.hoverId === m.id && state.mode === 'erase';
    const isSelected = selection.isSelected(m.id);
    const isSelHover = state.hoverId === m.id && state.mode === 'selection' && !isSelected;
    const baseColor = m.color || '#b6ff3c';
    const color = isEraseHover ? '#ff5b5b' : baseColor;
    drawMeasurementPath(m, {
      color, pathStyle: isEraseHover ? null : m.pathStyle,
      width: isSelected ? 4 : 3,
      dots: true,
      emphasizeDots: isSelected,
      glow: isSelected || isSelHover,
      label: state.measurementLabelsVisible === false ? null : circleArcTool.measurementCanvasLabel(m),
      labelColor: color,
      measurementId: m.id, labelT: m.labelT,
      labelOffset: m.labelOffset, labelNavVisible: state.hoverLabelId === m.id,
      labelLocked: measurementLock.isLocked(m),
      labelEdit: lengthEditController.canvasLengthEditStateForMeasurement(m),
      ...(state.measurementLabelsVisible === false ? {} : areaOverlayForMeasurement(m)),
    });
  }

  const rotateMeasurement = measurementsOnCurrentPage().find(m => m.id === state.rotateModeId);
  if (rotateMeasurement) drawRotationOverlay(rotateMeasurement);

  // in-progress
  if (state.inProgress) {
    const pts = state.inProgress.points.slice();
    if (previewTo) pts.push(previewTo);
    const isCalib = state.inProgress.type === 'calib';
    const page = state.inProgress.page || currentPage();
    const drawPts = continuousMeasurements.stackPointsForPage(state, page, pts);
    drawPolyline(drawPts, {
      color: isCalib ? '#ffb13c' : '#b6ff3c',
      width: 2,
      dashed: true,
      dots: true,
      labelColor: isCalib ? '#ffb13c' : '#b6ff3c',
      label: state.measurementLabelsVisible !== false && !isCalib && scaleForPage(page)
        ? `${formatLen(pxToInches(polylineLengthPx(pts), page))} ${unitModel.unitLabel(state.unit)}`
        : null,
    });
  }

  if (state.freehandDraft) {
    const page = state.freehandDraft.page || currentPage();
    const raw = state.freehandDraft.rawPoints || [];
    const livePx = state.freehandDraft.previewSegments?.length
      ? state.freehandDraft.previewSegments.reduce((sum, seg) => sum + cubicLengthPx(seg), 0)
      : polylineLengthPx(raw);
    const liveLabel = state.measurementLabelsVisible === false
      ? null
      : scaleForPage(page) ? `${formatLen(pxToInches(livePx, page))} ${unitModel.unitLabel(state.unit)}` : 'no scale';
    const drawRaw = continuousMeasurements.stackPointsForPage(state, page, raw);
    const drawAnchors = continuousMeasurements.stackPointsForPage(state, page, state.freehandDraft.anchorPoints?.length ? state.freehandDraft.anchorPoints : raw);
    const drawSegments = continuousMeasurements.stackSegmentsForPage(state, page, state.freehandDraft.previewSegments);
    if (state.freehandDraft.previewSegments?.length) {
      drawBezierSegments(drawSegments, {
        color: '#b6ff3c',
        width: 2,
        dashed: true,
        dots: false,
        label: liveLabel,
        labelColor: '#b6ff3c',
        labelPoints: flattenSegments(drawSegments, 18),
        rawPoints: drawRaw,
      });
    } else {
      drawPolyline(drawRaw, {
        color: '#b6ff3c',
        width: 2,
        dashed: true,
        dots: false,
        label: liveLabel,
        labelColor: '#b6ff3c',
      });
    }
    drawEndpointAnchors(drawAnchors, '#b6ff3c');
  }
  circleArcTool.drawDraft();
  marqueeSelection.draw();
  lengthEditController.bindActiveCanvasLengthInput();
  if (state.snapFeedback) svgRenderer.drawSnapFeedback(state.snapFeedback);
}

function redrawActivePreview() { redraw(state.inProgress ? getEffectiveCursor() : undefined); }

function drawMeasurementPath(m, opts) {
  if (isMixedMeasurement?.(m)) { drawMixedPath(m.mergeMemory?.sources || [], { ...opts, labelPoints: measurementDisplayPoints(m), anchorPoints: m.points || [], measurementId: m.id }); return; }
  if (isCircleMeasurement(m)) { drawCircle(m.circle, { ...opts, labelPoints: measurementDisplayPoints(m), anchorPoints: m.points || [], measurementId: m.id }); return; }
  if (isArcMeasurement(m)) { drawArc(m.arc, { ...opts, labelPoints: measurementDisplayPoints(m), anchorPoints: m.points || [], measurementId: m.id }); return; }
  if (isCurveMeasurement(m)) {
    drawBezierSegments(m.segments, {
      ...opts,
      labelPoints: measurementDisplayPoints(m),
      measurementId: m.id,
      showControls: opts.emphasizeDots && state.shiftHeld && !state.rotationDrag && !state.rotateModeId,
    });
  } else {
    drawPolyline(m.points, opts);
  }
}

function drawBezierSegments(segments, opts) { svgRenderer.drawBezierSegments(segments, { ...opts, labelHitboxes: state.labelHitboxes }); }

function drawEndpointAnchors(points, color) { svgRenderer.drawEndpointAnchors(points, color); }
function drawCircle(circle, opts) { svgRenderer.drawCircle(circle, { ...opts, labelHitboxes: state.labelHitboxes }); }
function drawArc(arc, opts) { svgRenderer.drawArc(arc, { ...opts, labelHitboxes: state.labelHitboxes }); }
function drawMixedPath(sources, opts) { svgRenderer.drawMixedPath(sources, { ...opts, labelHitboxes: state.labelHitboxes }); }

function drawPolyline(points, opts) { svgRenderer.drawPolyline(points, { ...opts, labelHitboxes: state.labelHitboxes }); }

function svgNode(tag, attrs = {}) { return window.TakeoffSvgRenderer.svgNode(tag, attrs); }
// ------- Sidebar list -------
function syncSidebarSelection() {
  measList.querySelectorAll('.meas-item').forEach(item => {
    item.classList.toggle('selected', selection.isSelected(item.dataset.measId));
  });
}

function buildMeasItem(m, sidebarMeta = {}) {
  const item = document.createElement('div');
  const itemModel = sidebarController.buildMeasurementItemViewModel({
    measurement: m,
    currentPage: currentPage(),
    selectedId: state.selectedId,
    unit: state.unit,
    cleanMeasurementName,
    formatLength: formatLen,
    unitLabel: unitModel.unitLabel,
    measurementItemClass: sidebarView.measurementItemClass,
    pathCategoryVisibilityKey: sidebarMeta.pathCategoryVisibilityKey,
    pathCategoryVisible: sidebarMeta.pathCategoryVisible,
    pathCategoryHidden: sidebarMeta.pathCategoryHidden,
    pathVisibilityHidden: sidebarMeta.pathVisibilityHidden,
  });
  const onOtherPage = itemModel.onOtherPage;
  m.name = itemModel.name;
  item.className = itemModel.className;
  item.classList.toggle('selected', selection.isSelected(m.id));
  item.dataset.measId = m.id;
  item.innerHTML = sidebarView.buildMeasurementItemMarkup(itemModel);
  const nameInput = item.querySelector('.name');
  const startNameEdit = () => {
    nameInput.dataset.originalName = cleanMeasurementName(m.name, m);
    nameInput.removeAttribute('readonly');
    nameInput.focus();
    nameInput.select();
  };
  const commitNameEdit = () => {
    m.name = cleanMeasurementName(nameInput.value, m);
    nameInput.value = m.name;
    nameInput.setAttribute('readonly', '');
    nameInput.setSelectionRange(0, 0);
  };
  nameInput.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    startNameEdit();
  });
  nameInput.addEventListener('keydown', (e) => {
    if (nameInput.hasAttribute('readonly')) return;
    if (e.key === 'Escape') {
      m.name = cleanMeasurementName(nameInput.dataset.originalName, m);
      nameInput.value = m.name;
      nameInput.setAttribute('readonly', '');
      nameInput.setSelectionRange(0, 0);
      nameInput.blur();
      e.stopPropagation();
      e.preventDefault();
    } else if (e.key === 'Enter') {
      commitNameEdit();
      nameInput.blur();
      e.stopPropagation();
      e.preventDefault();
    }
  });
  nameInput.addEventListener('blur', commitNameEdit);
  item.startNameEdit = startNameEdit;
  lengthEditController.bindSidebarLengthInput(item, m);
  item.querySelector('.del').addEventListener('click', (e) => {
    e.stopPropagation();
    const historyBefore = createHistorySnapshot();
    if (deleteMeasurementFromState(m.id)) {
      recordHistory(historyBefore, 'run deletion');
      renderList();
      redraw();
    }
  });
  item.addEventListener('contextmenu', async (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onOtherPage) await goToPage(m.page);
    setMode('selection');
    openContextMenu(e.clientX, e.clientY, m.id, { kind: 'sidebar-row', measurementId: m.id });
    renderList();
    redraw();
  });
  item.addEventListener('click', async (e) => {
    if (!sidebarModel.shouldSelectMeasurementFromSidebarClick(e.target)) return;
    if (onOtherPage) await goToPage(m.page);
    setMode('selection');
    sidebarController.selectMeasurementRowFromSidebar({ measurementId: m.id, event: e, selection, renderList, syncSidebarSelection, redraw });
  });
  return item;
}

function buildPathGroupItem(group) {
  const groupEl = document.createElement('section');
  const header = document.createElement('div');
  const runs = document.createElement('div');
  groupEl.className = [
    'path-group',
    group.isLegacy ? 'legacy' : '',
    group.categoryVisible === false || group.isVisible === false ? 'hidden' : '',
  ].filter(Boolean).join(' ');
  groupEl.dataset.pathGroupId = group.id;
  header.className = 'path-group-row';
  header.innerHTML = sidebarView.buildPathGroupMarkup(group);
  runs.className = 'path-group-runs';
  for (const row of group.measurementRows || []) runs.appendChild(buildMeasItem(row.measurement, row));
  groupEl.appendChild(header);
  groupEl.appendChild(runs);
  return groupEl;
}

function appendPathGroups(groups, parent = measList) {
  for (const group of groups || []) parent.appendChild(buildPathGroupItem(group));
}

function buildPageGroupItem(section) {
  const groupEl = document.createElement('section');
  const header = document.createElement('div');
  const runs = document.createElement('div');
  groupEl.className = ['path-group', 'page-group', section.collapsed ? 'collapsed' : ''].filter(Boolean).join(' ');
  groupEl.dataset.pageGroupPage = section.page;
  header.className = 'page-group-row';
  header.innerHTML = sidebarView.buildPageGroupMarkup(section);
  runs.className = 'path-group-runs';
  runs.id = section.runsId;
  runs.hidden = !!section.collapsed;
  for (const row of section.measurementRows || []) runs.appendChild(buildMeasItem(row.measurement, row));
  header.querySelector('[data-page-group-toggle]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (!state.collapsedPageGroups) state.collapsedPageGroups = {};
    if (section.collapsed) delete state.collapsedPageGroups[section.page];
    else state.collapsedPageGroups[section.page] = true;
    renderList();
    saveActiveDocument();
  });
  groupEl.appendChild(header);
  groupEl.appendChild(runs);
  return groupEl;
}

function appendPageGroups(sections, parent = measList) {
  for (const section of sections || []) parent.appendChild(buildPageGroupItem(section));
}

function appendPathGroupCategories(sections, controls) {
  const markup = sidebarView.buildCategoryVisibilityToolbarMarkup(controls);
  if (markup) {
    const toolbar = document.createElement('div');
    toolbar.innerHTML = markup.trim();
    measList.appendChild(toolbar.firstElementChild);
  }
  for (const section of sections || []) {
    const sectionEl = document.createElement('section');
    const header = document.createElement('div');
    sectionEl.className = `path-category-section${section.categoryVisible === false ? ' category-hidden' : ''}`;
    header.className = 'path-category-header';
    header.innerHTML = sidebarView.buildCategoryHeaderMarkup(section);
    sectionEl.appendChild(header);
    measList.appendChild(sectionEl);
  }
}

function renderList() {
  measList.innerHTML = '';
  updateExportButtons();
  const model = sidebarModel.buildSidebarModel({
    measurements: state.measurements,
    currentPage: currentPage(),
    sidebarTab: state.sidebarTab,
    pageCount: documentPageCount(),
    unit: state.unit,
    pathCategoryVisibility: stateStore.pathCategoryVisibilityForAggregation(state),
    collapsedPageGroups: state.collapsedPageGroups,
  });
  sidebarPathGroupsById = new Map((model.pathGroups || []).map(group => [group.id, group]));
  updateSidebarScopeChrome(model);
  if (model.effectiveSidebarTab === 'categories') appendPathGroupCategories(model.categorySections, model.categoryVisibilityControls);
  else if (model.effectiveSidebarTab === 'page') (model.measurementRowsForTab || []).forEach(row => measList.appendChild(buildMeasItem(row.measurement, row)));
  else if (model.effectiveSidebarTab === 'all') appendPageGroups(model.pageSections);
  else if (model.effectiveSidebarTab === 'report') window.TakeoffSession.appendBuyList(measList, model.buyListRows, sidebarView);

  $('totalLen').textContent = model.totalLenText;
  $('runCount').textContent = model.runCountText;
  $('averageMetric').textContent = model.averageText || '';
  $('totalUnit').textContent = model.totalUnitText || '';
}

// init
try { state.onboardingStatusSeen = localStorage.getItem(ONBOARDING_STATUS_KEY) === '1'; } catch (_) { /* ignore */ }
window.TakeoffAverageQaFixture?.loadIfRequested?.({ state, resetDocState, baseCanvas, baseCtx,
  configureCanvasCssSize, configureDrawCanvas, onPageReady, setMode, saveActiveDocument });
applyTransform();
updateStatus();
updateExportButtons();
updateScaleLabel();
if (!state.onboardingStatusSeen) markOnboardingStatusSeen();
syncSnapToggle();
takeoffSession.load().then(async payload => {
  const doc = payload?.documents?.[0];
  const file = window.TakeoffSession.fileFromDocument(doc);
  if (!file) return;
  await loadFile(file);
  if (doc.measurements) stateStore.setMeasurements(state, doc.measurements, {});
  Object.assign(state.pageScales, doc.pageScales || {});
  state.pxPerInch = doc.pxPerInch || state.pxPerInch;
  if (payload.polarLock === false) state.polarLock = false;
  syncSnapToggle(); renderList(); redraw(); updateScaleLabel();
});
