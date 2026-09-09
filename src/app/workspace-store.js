(function () {
  const DEFAULT_KEY = 'takeoff.workspace.v1';
  const DB_NAME = 'takeoff-workspace';
  const STORE_NAME = 'workspace';

  function cloneJson(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function sourceObject(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  function serializeDocument(doc) {
    const source = sourceObject(doc);
    return {
      id: source.id,
      name: source.name || 'Untitled',
      pdfFileName: source.pdfFileName || source.name || 'Untitled',
      pdfPage: source.pdfPage || 1,
      pdfPages: source.pdfPages || 1,
      pdfSourceData: source.pdfSourceData || null,
      sourceBytes: source.sourceBytes || source.pdfSourceData || null,
      sourceKind: source.pdfSourceData || source.pdf ? 'pdf' : (source.imageBitmap || source.sourceKind === 'image' ? 'image' : null),
      continuousScrollMode: !!source.continuousScrollMode,
      continuousScrollPreferences: cloneJson(source.continuousScrollPreferences) || {},
      pathCategoryVisibility: cloneJson(source.pathCategoryVisibility) || {},
      measurementLabelsVisible: source.measurementLabelsVisible !== false,
      zoom: source.zoom,
      panX: source.panX,
      panY: source.panY,
      activeFitMode: source.activeFitMode || null,
      pxPerInch: source.pxPerInch || null,
      pageScales: { ...(source.pageScales || {}) },
      pageScaleReferences: cloneJson(source.pageScaleReferences) || {},
      nextRunNumber: source.nextRunNumber || 1,
      nextMergedPathNumber: source.nextMergedPathNumber || 1,
      nextMeasurementPanelOrder: source.nextMeasurementPanelOrder || 1,
      measurements: cloneJson(source.measurements) || [],
      sidebarTab: source.sidebarTab || 'page',
      collapsedPageGroups: { ...(source.collapsedPageGroups || {}) },
    };
  }

  function serializeWorkspace(state = {}) {
    const source = sourceObject(state);
    const documents = Array.isArray(source.documents)
      ? source.documents.map(serializeDocument).filter(doc => doc.sourceBytes || (doc.measurements || []).length)
      : [];
    return {
      version: 1,
      savedAt: Date.now(),
      unit: source.unit || 'ft',
      polarLock: source.polarLock === true,
      snapToPaths: source.snapToPaths === true,
      pathTemplates: cloneJson(source.pathTemplates) || [],
      activePathTemplateId: source.activePathTemplateId || null,
      activePathId: source.activePathId || null,
      activeDocId: source.activeDocId || documents[0]?.id || null,
      documents,
    };
  }

  function canRestore(payload) {
    const source = sourceObject(payload);
    return source.version === 1 && Array.isArray(source.documents) && source.documents.length > 0;
  }

  function openDatabase(indexedDB) {
    if (!indexedDB?.open) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function createWorkspaceStore(options = {}) {
    const indexedDB = Object.prototype.hasOwnProperty.call(options, 'indexedDB')
      ? options.indexedDB
      : (typeof window !== 'undefined' ? window.indexedDB : null);
    const memory = options.memory || { payload: null };
    const key = options.key || DEFAULT_KEY;

    async function save(state) {
      const payload = serializeWorkspace(state);
      memory.payload = payload;
      const db = await openDatabase(indexedDB);
      if (!db) return payload;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(payload, key);
          tx.oncomplete = () => {
            db.close();
            resolve(payload);
          };
          tx.onerror = () => {
            db.close();
            resolve(payload);
          };
        } catch (_) {
          resolve(payload);
        }
      });
    }

    async function load() {
      const db = await openDatabase(indexedDB);
      if (!db) return canRestore(memory.payload) ? memory.payload : null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const request = tx.objectStore(STORE_NAME).get(key);
          request.onsuccess = () => {
            db.close();
            const payload = request.result;
            resolve(canRestore(payload) ? payload : (canRestore(memory.payload) ? memory.payload : null));
          };
          request.onerror = () => {
            db.close();
            resolve(canRestore(memory.payload) ? memory.payload : null);
          };
        } catch (_) {
          resolve(canRestore(memory.payload) ? memory.payload : null);
        }
      });
    }

    async function clear() {
      memory.payload = null;
      const db = await openDatabase(indexedDB);
      if (!db) return true;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(key);
          tx.oncomplete = () => {
            db.close();
            resolve(true);
          };
          tx.onerror = () => {
            db.close();
            resolve(false);
          };
        } catch (_) {
          resolve(false);
        }
      });
    }

    return { save, load, clear, serializeWorkspace, serializeDocument, canRestore };
  }

  window.TakeoffWorkspaceStore = {
    DEFAULT_KEY,
    serializeWorkspace,
    serializeDocument,
    canRestore,
    createWorkspaceStore,
  };
})();
