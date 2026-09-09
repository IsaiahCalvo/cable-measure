(function () {
  const ROLES = new Set(['linear', 'area', 'count']);
  const UNIT_TO_INCH = { in: 1, ft: 12, yd: 36, cm: 0.393700787, m: 39.3700787 };
  const UNIT_LABEL = { in: 'in', ft: 'ft', yd: 'yd', cm: 'cm', m: 'm' };

  function sourceObject(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  function cleanString(value) {
    const text = String(value ?? '').trim();
    return text || null;
  }

  function unitToInch(unit) {
    return UNIT_TO_INCH[unit] || UNIT_TO_INCH.ft;
  }

  function unitLabel(unit) {
    return UNIT_LABEL[unit] || unit || 'ft';
  }

  function normalizeRole(value) {
    const role = String(value || '').trim().toLowerCase();
    return ROLES.has(role) ? role : 'linear';
  }

  function normalizeWastePercent(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) return 0;
    return Math.min(1000, number);
  }

  function normalizeMultiplier(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return 1;
    return number;
  }

  function isCountMeasurement(measurement) {
    const shape = sourceObject(measurement?.shape);
    return shape.active === 'count'
      || shape.kind === 'count'
      || measurement?.drawType === 'count';
  }

  function isAreaMeasurement(measurement) {
    const shape = sourceObject(measurement?.shape);
    if (shape.active === 'area' || shape.kind === 'area' || measurement?.drawType === 'area') return true;
    return measurement?.area?.enabled === true;
  }

  function measurementRole(measurement) {
    if (isCountMeasurement(measurement)) return 'count';
    if (isAreaMeasurement(measurement)) return 'area';
    return 'linear';
  }

  function quantityUnitLabel(role, unit) {
    if (role === 'count') return 'ea';
    if (role === 'area') return `${unitLabel(unit)}\u00b2`;
    return unitLabel(unit);
  }

  function inchesToUnit(inches, unit) {
    return inches / unitToInch(unit);
  }

  function squareInchesToUnit(squareInches, unit) {
    const size = unitToInch(unit);
    return squareInches / (size * size);
  }

  function netQuantity(measurement, unit = 'ft') {
    const role = measurementRole(measurement);
    if (role === 'count') {
      const count = Number(measurement?.countQuantity);
      return Number.isFinite(count) && count > 0 ? count : 1;
    }
    if (role === 'area') {
      const squareInches = Number(measurement?.areaSqInches);
      if (!Number.isFinite(squareInches)) return null;
      return squareInchesToUnit(squareInches, unit);
    }
    const inches = Number(measurement?.lengthInches);
    if (!Number.isFinite(inches)) return null;
    return inchesToUnit(inches, unit);
  }

  function isQuantityScaled(measurement) {
    if (isCountMeasurement(measurement)) return true;
    if (isAreaMeasurement(measurement)) {
      return measurement?.areaSqInches != null && Number.isFinite(Number(measurement.areaSqInches));
    }
    return measurement?.lengthInches != null && Number.isFinite(Number(measurement.lengthInches));
  }

  function orderQuantity(net, wastePercent, multiplier, role) {
    if (net == null || !Number.isFinite(Number(net))) return null;
    const raw = Number(net) * (1 + normalizeWastePercent(wastePercent) / 100) * normalizeMultiplier(multiplier);
    if (!Number.isFinite(raw)) return null;
    if (role === 'count') return Math.round(raw);
    return Math.round(raw * 100) / 100;
  }

  function takeoffFieldsFromSource(source = {}) {
    const object = sourceObject(source);
    return {
      takeoffRole: normalizeRole(object.takeoffRole),
      wastePercent: normalizeWastePercent(object.wastePercent),
      multiplier: normalizeMultiplier(object.multiplier),
    };
  }

  function formatQuantity(value, role, unit) {
    if (value == null || !Number.isFinite(Number(value))) return '—';
    if (role === 'count') return String(Math.round(Number(value)));
    return Number(value).toFixed(2);
  }

  function canvasLabel(measurement, { formatLen, formatArea, unitLabel: lengthUnit, areaUnitLabel } = {}) {
    const role = measurementRole(measurement);
    if (role === 'count') {
      const count = netQuantity(measurement);
      return `${count} ea`;
    }
    if (role === 'area') {
      if (measurement?.areaSqInches == null) return 'no scale';
      if (typeof formatArea === 'function') return `${formatArea(measurement.areaSqInches)} ${areaUnitLabel || 'ft\u00b2'}`;
      return `${formatQuantity(netQuantity(measurement), 'area')} ${areaUnitLabel || 'ft\u00b2'}`;
    }
    if (measurement?.lengthInches == null) return 'no scale';
    if (typeof formatLen === 'function') return `${formatLen(measurement.lengthInches)} ${lengthUnit || 'ft'}`;
    return `${formatQuantity(netQuantity(measurement), 'linear')} ${lengthUnit || 'ft'}`;
  }

  function groupKey(measurement) {
    const pathTemplateId = cleanString(measurement?.pathTemplateId);
    const pathId = cleanString(measurement?.pathId);
    if (pathTemplateId && pathId) return `path:${pathTemplateId}:${pathId}`;
    return `legacy:${cleanString(measurement?.pathName) || 'path'}`;
  }

  function addQuantity(target, role, amount) {
    if (amount == null || !Number.isFinite(Number(amount))) return;
    target[role] = (target[role] || 0) + Number(amount);
  }

  function buildBuyList(measurements, { unit = 'ft', page = null, visibleOnly = true } = {}) {
    const groups = new Map();
    for (const measurement of measurements || []) {
      if (page != null && Number(measurement?.page) !== Number(page)) continue;
      if (visibleOnly && (measurement?.hidden === true || measurement?.visible === false)) continue;
      const role = measurementRole(measurement);
      const fields = takeoffFieldsFromSource(measurement);
      const key = `${groupKey(measurement)}:${role}`;
      let group = groups.get(key);
      if (!group) {
        group = {
          key,
          pathTemplateId: measurement?.pathTemplateId || null,
          pathId: measurement?.pathId || null,
          displayName: cleanString(measurement?.pathName) || 'Path',
          categoryName: cleanString(measurement?.pathCategoryName) || '',
          color: measurement?.color || '#7d8a91',
          role,
          wastePercent: fields.wastePercent,
          multiplier: fields.multiplier,
          runCount: 0,
          scaledCount: 0,
          unscaledCount: 0,
          net: 0,
          hasScaled: false,
        };
        groups.set(key, group);
      }
      group.runCount += 1;
      const net = netQuantity(measurement, unit);
      if (net == null) {
        group.unscaledCount += 1;
        continue;
      }
      group.scaledCount += 1;
      group.hasScaled = true;
      group.net += net;
      group.wastePercent = fields.wastePercent;
      group.multiplier = fields.multiplier;
    }

    return [...groups.values()].map((group) => {
      const net = group.hasScaled ? group.net : null;
      return {
        ...group,
        net,
        order: orderQuantity(net, group.wastePercent, group.multiplier, group.role),
        unitLabel: quantityUnitLabel(group.role, unit),
        netText: formatQuantity(net, group.role, unit),
        orderText: formatQuantity(orderQuantity(net, group.wastePercent, group.multiplier, group.role), group.role, unit),
      };
    });
  }

  function summarizeBuyList(rows, unit = 'ft') {
    const nets = { linear: 0, area: 0, count: 0 };
    const orders = { linear: 0, area: 0, count: 0 };
    let unscaledCount = 0;
    for (const row of rows || []) {
      unscaledCount += Number(row.unscaledCount || 0);
      if (row.net == null) continue;
      addQuantity(nets, row.role, row.net);
      addQuantity(orders, row.role, row.order);
    }
    const parts = [];
    if (nets.linear) parts.push(`${formatQuantity(orders.linear, 'linear')} ${unitLabel(unit)}`);
    if (nets.area) parts.push(`${formatQuantity(orders.area, 'area')} ${unitLabel(unit)}\u00b2`);
    if (nets.count) parts.push(`${formatQuantity(orders.count, 'count')} ea`);
    return {
      nets,
      orders,
      unscaledCount,
      totalText: parts.length ? parts.join(' · ') : '—',
    };
  }

  window.TakeoffQuantities = {
    ROLES,
    normalizeRole,
    normalizeWastePercent,
    normalizeMultiplier,
    isCountMeasurement,
    isAreaMeasurement,
    measurementRole,
    quantityUnitLabel,
    netQuantity,
    isQuantityScaled,
    orderQuantity,
    takeoffFieldsFromSource,
    formatQuantity,
    canvasLabel,
    buildBuyList,
    summarizeBuyList,
  };
})();
