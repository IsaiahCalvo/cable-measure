(function () {
  const TAU = Math.PI * 2;
  const DEG = 180 / Math.PI;
  const POLAR_FAMILY_DEG = [0, 45, 90, 135, 180, -45, -90, -135, -180];
  const DEFAULT_TOLERANCE_DEG = 4;
  const SHIFT_STEP_DEG = 15;

  function finitePoint(point) {
    return !!(point && Number.isFinite(point.x) && Number.isFinite(point.y));
  }

  function clampToPage(point, pageSize) {
    if (!pageSize || !Number.isFinite(pageSize.width) || !Number.isFinite(pageSize.height)) return point;
    return {
      x: Math.max(0, Math.min(pageSize.width, point.x)),
      y: Math.max(0, Math.min(pageSize.height, point.y)),
    };
  }

  function normalizeDeg(value) {
    let deg = value;
    while (deg <= -180) deg += 360;
    while (deg > 180) deg -= 360;
    return deg;
  }

  function nearestFamilyDeg(angleDeg, family) {
    let best = family[0];
    let bestDelta = Infinity;
    for (const candidate of family) {
      const delta = Math.abs(normalizeDeg(angleDeg - candidate));
      if (delta < bestDelta) {
        best = candidate;
        bestDelta = delta;
      }
    }
    return { deg: best, delta: bestDelta };
  }

  function pointFromAngle(from, dist, angleRad, pageSize) {
    return clampToPage({
      x: from.x + Math.cos(angleRad) * dist,
      y: from.y + Math.sin(angleRad) * dist,
    }, pageSize);
  }

  function snapToStep(from, to, stepDeg, pageSize) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (!dist) return to;
    const step = (stepDeg / 180) * Math.PI;
    const snapped = Math.round(Math.atan2(dy, dx) / step) * step;
    return pointFromAngle(from, dist, snapped, pageSize);
  }

  function snapToPolarFamily(from, to, { force = false, toleranceDeg = DEFAULT_TOLERANCE_DEG, pageSize } = {}) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (!dist) return { point: to, locked: false, angleDeg: null };
    const angleDeg = Math.atan2(dy, dx) * DEG;
    const nearest = nearestFamilyDeg(angleDeg, POLAR_FAMILY_DEG);
    if (!force && nearest.delta > toleranceDeg) {
      return { point: to, locked: false, angleDeg: normalizeDeg(angleDeg) };
    }
    return {
      point: pointFromAngle(from, dist, nearest.deg / DEG, pageSize),
      locked: true,
      angleDeg: nearest.deg === -180 ? 180 : nearest.deg,
    };
  }

  function snapDraftPoint(from, to, {
    polarLock = false,
    shiftKey = false,
    toleranceDeg = DEFAULT_TOLERANCE_DEG,
    pageSize = null,
  } = {}) {
    if (!finitePoint(from) || !finitePoint(to)) return to;
    if (polarLock) {
      const polar = snapToPolarFamily(from, to, { force: shiftKey, toleranceDeg, pageSize });
      if (polar.locked) return polar.point;
      return to;
    }
    if (shiftKey) return snapToStep(from, to, SHIFT_STEP_DEG, pageSize);
    return to;
  }

  function polarFeedback(from, to, options = {}) {
    if (!options.polarLock || !finitePoint(from) || !finitePoint(to)) return null;
    const result = snapToPolarFamily(from, to, options);
    return result.locked ? { angleDeg: result.angleDeg, point: result.point } : null;
  }

  window.TakeoffPolarLock = {
    POLAR_FAMILY_DEG,
    DEFAULT_TOLERANCE_DEG,
    SHIFT_STEP_DEG,
    snapToStep,
    snapToPolarFamily,
    snapDraftPoint,
    polarFeedback,
    normalizeDeg,
  };
})();
