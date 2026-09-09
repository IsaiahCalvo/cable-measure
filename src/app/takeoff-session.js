(function () {
  function closeRing(points, samePoint) {
    const list = (points || []).map(point => ({ x: point.x, y: point.y }));
    if (list.length < 3) return list;
    const first = list[0];
    const last = list[list.length - 1];
    if (!samePoint(first, last)) list.push({ x: first.x, y: first.y });
    return list;
  }

  function nearFirstPoint(points, point, tolerance) {
    const first = points?.[0];
    if (!first || !point) return false;
    return Math.hypot(point.x - first.x, point.y - first.y) <= tolerance;
  }

  function appendBuyList(measList, rows, view) {
    if (!measList || !view?.buildBuyListRowMarkup) return;
    for (const row of rows || []) {
      const article = document.createElement('article');
      article.className = 'path-group buy-list-row';
      article.dataset.buyListKey = row.key;
      article.innerHTML = view.buildBuyListRowMarkup(row);
      measList.appendChild(article);
    }
    if (!(rows || []).length) {
      const empty = document.createElement('div');
      empty.className = 'buy-list-empty';
      empty.textContent = 'Trace Area, Count, or Length runs to build a buy list. Waste lives in Path Settings.';
      measList.appendChild(empty);
    }
  }

  function syncPolarToggle(button, enabled) {
    if (!button) return;
    button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    button.classList.toggle('active', false);
  }

  function createTakeoffSession(deps = {}) {
    const workspaceStore = deps.workspaceStore || window.TakeoffWorkspaceStore?.createWorkspaceStore?.();
    let persistTimer = 0;

    function persist(state, immediate = false) {
      if (!workspaceStore?.save) return;
      const write = () => workspaceStore.save(state).catch(() => {});
      if (immediate) {
        clearTimeout(persistTimer);
        write();
        return;
      }
      clearTimeout(persistTimer);
      persistTimer = setTimeout(write, 400);
    }

    if (typeof window !== 'undefined' && deps.state) {
      window.addEventListener('beforeunload', () => persist(deps.state, true));
    }

    return {
      closeRing,
      nearFirstPoint,
      appendBuyList,
      syncPolarToggle,
      persist,
      load: () => workspaceStore?.load?.() || Promise.resolve(null),
    };
  }

  function fileFromDocument(doc) {
    const bytes = doc?.sourceBytes || doc?.pdfSourceData;
    if (!bytes) return null;
    const image = doc.sourceKind === 'image';
    const name = doc.pdfFileName || doc.name || (image ? 'plan.png' : 'plan.pdf');
    const type = image ? 'image/png' : 'application/pdf';
    try {
      return new File([bytes], name, { type });
    } catch (_) {
      return null;
    }
  }

  window.TakeoffSession = {
    closeRing,
    nearFirstPoint,
    appendBuyList,
    syncPolarToggle,
    fileFromDocument,
    createTakeoffSession,
  };
})();
