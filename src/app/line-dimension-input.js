(function () {
  function createController({
    state,
    scaleForPage,
    parseLengthInUnit,
    sanitizeDimensionInput,
    unitLabel,
    cursorPoint,
    finishMeasurement,
    redraw,
    showStatus,
  } = {}) {
    function activeDraft() {
      const draft = state?.inProgress;
      return state?.mode === 'measure'
        && draft?.type === 'measure'
        && draft.points?.length === 1
        ? draft
        : null;
    }

    function typedLengthPx(draft = activeDraft()) {
      if (!draft?.dimensionInput) return null;
      const lengthInches = parseLengthInUnit(draft.dimensionInput);
      const pxPerInch = scaleForPage(draft.page);
      return lengthInches > 0 && pxPerInch > 0 ? lengthInches * pxPerInch : null;
    }

    function effectivePreviewPoint(point = cursorPoint?.()) {
      const draft = activeDraft();
      const lengthPx = typedLengthPx(draft);
      if (!draft || !point || !(lengthPx > 0)) return point;
      const start = draft.points[0];
      const dx = point.x - start.x;
      const dy = point.y - start.y;
      const cursorDistance = Math.hypot(dx, dy);
      const ux = cursorDistance > 0 ? dx / cursorDistance : 1;
      const uy = cursorDistance > 0 ? dy / cursorDistance : 0;
      return {
        x: start.x + ux * lengthPx,
        y: start.y + uy * lengthPx,
      };
    }

    function promptModel() {
      const draft = activeDraft();
      if (!draft?.dimensionInput) return null;
      return {
        title: 'Line · Length',
        step: 'Type length · Enter to set',
        metricText: `L ${draft.dimensionInput} ${unitLabel()} · Enter to set`,
      };
    }

    function redrawPreview() {
      redraw(effectivePreviewPoint(cursorPoint?.()));
    }

    function handleKey(event) {
      const draft = activeDraft();
      if (!draft || event.ctrlKey || event.metaKey || event.altKey) return false;
      const key = String(event.key || '');
      if ((key >= '0' && key <= '9') || key === '.') {
        draft.dimensionInput = sanitizeDimensionInput(`${draft.dimensionInput || ''}${key}`);
        redrawPreview();
        return true;
      }
      if (key === 'Backspace' && draft.dimensionInput) {
        draft.dimensionInput = draft.dimensionInput.slice(0, -1);
        redrawPreview();
        return true;
      }
      if (key !== 'Enter' || !draft.dimensionInput) return false;
      const point = effectivePreviewPoint(cursorPoint?.());
      if (!point || !(typedLengthPx(draft) > 0)) {
        showStatus('Set a page scale and enter a positive length.', 2200, { force: true });
        return true;
      }
      draft.points.push(point);
      finishMeasurement();
      return true;
    }

    return {
      activeDraft,
      effectivePreviewPoint,
      promptModel,
      handleKey,
    };
  }

  window.TakeoffLineDimensionInput = {
    createController,
  };
})();
