(function () {
  function finitePositive(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : null;
  }

  function checkDimension({ measuredInches, statedInches } = {}) {
    const measured = finitePositive(measuredInches);
    const stated = finitePositive(statedInches);
    if (measured == null || stated == null) {
      return {
        kind: 'unknown',
        percent: null,
        text: 'Enter the printed length to check the current scale.',
      };
    }
    const percent = Math.abs(measured - stated) / stated * 100;
    const kind = percent <= 1 ? 'good' : (percent <= 5 ? 'warn' : 'bad');
    const rounded = percent < 10 ? percent.toFixed(2) : percent.toFixed(1);
    const relation = measured > stated ? 'long' : (measured < stated ? 'short' : 'exact');
    if (kind === 'good') {
      return {
        kind,
        percent,
        text: relation === 'exact'
          ? 'Current scale matches this dimension.'
          : `Current scale is within 1% (${rounded}% ${relation}).`,
      };
    }
    if (kind === 'warn') {
      return { kind, percent, text: `Current scale is ${rounded}% ${relation} — check before tracing.` };
    }
    return { kind, percent, text: `Current scale is ${rounded}% ${relation}. Recalibrate before tracing.` };
  }

  function measuredInchesFromPixels(lengthPx, pxPerInch) {
    const px = finitePositive(lengthPx);
    const scale = finitePositive(pxPerInch);
    if (px == null || scale == null) return null;
    return px / scale;
  }

  window.TakeoffScaleCheck = {
    checkDimension,
    measuredInchesFromPixels,
  };
})();
