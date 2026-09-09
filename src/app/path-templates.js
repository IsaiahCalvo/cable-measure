(function () {
  const DEFAULT_TEMPLATE_ID = 'default-path-template';
  const DEFAULT_PATH_ID = 'default-path';
  const DEFAULT_STROKE_COLOR = '#b6ff3c';
  const DEFAULT_ANCHOR_FILL = '#ffffff';
  const VALID_GEOMETRIES = new Set(['line', 'freehand']);
  const VALID_STROKE_STYLES = new Set(['solid', 'dashed', 'dotted']);
  const VALID_TAKEOFF_ROLES = new Set(['linear', 'area', 'count']);
  let generatedId = 0;

  function cloneValue(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function sourceObject(value) {
    return value && typeof value === 'object' ? value : {};
  }

  function hasOwn(source, key) {
    return Object.prototype.hasOwnProperty.call(source, key);
  }

  function cleanString(value, fallback) {
    return cleanOptionalString(value) || fallback;
  }

  function cleanOptionalString(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function createId(prefix) {
    generatedId += 1;
    return `${prefix}-${Date.now().toString(36)}-${generatedId}`;
  }

  function defaultPathIdForTemplate(templateId) {
    return templateId === DEFAULT_TEMPLATE_ID ? DEFAULT_PATH_ID : `${templateId}-default-path`;
  }

  function normalizeStroke(stroke) {
    const source = sourceObject(stroke);
    const color = cleanString(source.color, DEFAULT_STROKE_COLOR);
    const style = VALID_STROKE_STYLES.has(source.style) ? source.style : 'solid';
    const borderMatchesFill = typeof source.borderMatchesFill === 'boolean'
      ? source.borderMatchesFill
      : true;
    const border = borderMatchesFill
      ? color
      : cleanString(source.border, color);
    return { color, style, border, borderMatchesFill };
  }

  function normalizeAnchors(anchors, stroke) {
    const source = sourceObject(anchors);
    const borderMatchesStroke = typeof source.borderMatchesStroke === 'boolean'
      ? source.borderMatchesStroke
      : true;
    const border = borderMatchesStroke
      ? stroke.color
      : cleanString(source.border, stroke.color);
    return {
      fill: cleanString(source.fill, DEFAULT_ANCHOR_FILL),
      border,
      borderMatchesStroke,
    };
  }

  function normalizePathCategory(source) {
    const pathCategory = sourceObject(source.pathCategory);
    const category = sourceObject(source.category);
    const id = cleanOptionalString(source.pathCategoryId)
      || cleanOptionalString(source.categoryId)
      || cleanOptionalString(pathCategory.id)
      || cleanOptionalString(category.id);
    const name = cleanOptionalString(source.pathCategoryName)
      || cleanOptionalString(source.categoryName)
      || (typeof source.pathCategory === 'string' ? cleanOptionalString(source.pathCategory) : '')
      || (typeof source.category === 'string' ? cleanOptionalString(source.category) : '')
      || cleanOptionalString(pathCategory.name)
      || cleanOptionalString(category.name);
    return { id, name };
  }

  function normalizeOrder(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function normalizeTakeoffRole(value) {
    return VALID_TAKEOFF_ROLES.has(value) ? value : 'linear';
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

  function createDefaultPath(templateId = DEFAULT_TEMPLATE_ID) {
    return {
      id: defaultPathIdForTemplate(templateId),
      templateId,
      name: 'Path',
      geometry: 'line',
      stroke: {
        color: DEFAULT_STROKE_COLOR,
        style: 'solid',
        border: DEFAULT_STROKE_COLOR,
        borderMatchesFill: true,
      },
      anchors: {
        fill: DEFAULT_ANCHOR_FILL,
        border: DEFAULT_STROKE_COLOR,
        borderMatchesStroke: true,
      },
      takeoffRole: 'linear',
      wastePercent: 0,
      multiplier: 1,
      order: 0,
    };
  }

  function normalizePath(path, options = {}) {
    const source = sourceObject(path);
    const templateId = cleanString(options.templateId || source.templateId, DEFAULT_TEMPLATE_ID);
    const stroke = normalizeStroke(source.stroke);
    const category = normalizePathCategory(source);
    const normalized = {
      id: cleanOptionalString(source.id) || options.id || createId('path'),
      templateId,
      name: cleanString(source.name, options.nameFallback || 'Untitled path'),
      geometry: VALID_GEOMETRIES.has(source.geometry) ? source.geometry : 'line',
      stroke,
      anchors: normalizeAnchors(source.anchors, stroke),
      takeoffRole: normalizeTakeoffRole(source.takeoffRole),
      wastePercent: normalizeWastePercent(source.wastePercent),
      multiplier: normalizeMultiplier(source.multiplier),
      order: normalizeOrder(source.order, options.order || 0),
    };
    if (category.id || category.name) {
      if (category.id) normalized.pathCategoryId = category.id;
      if (category.name) normalized.pathCategoryName = category.name;
    }
    return normalized;
  }

  function createPath(input = {}, options = {}) {
    return normalizePath(input, {
      ...options,
      id: options.id || createId('path'),
      nameFallback: options.nameFallback || 'Path',
    });
  }

  function createDefaultPathTemplate() {
    return {
      id: DEFAULT_TEMPLATE_ID,
      title: 'Default',
      paths: [createDefaultPath(DEFAULT_TEMPLATE_ID)],
    };
  }

  function normalizePathTemplate(template, options = {}) {
    const source = sourceObject(template);
    const id = cleanOptionalString(source.id) || options.id || createId('path-template');
    const paths = Array.isArray(source.paths)
      ? source.paths.map((path, index) => normalizePath(path, { templateId: id, order: index }))
      : [];
    return {
      id,
      title: cleanString(source.title, options.titleFallback || 'Untitled template'),
      paths: paths.length ? paths.sort((a, b) => a.order - b.order) : [createDefaultPath(id)],
    };
  }

  function createPathTemplate(input = {}, options = {}) {
    return normalizePathTemplate(input, {
      ...options,
      id: options.id || createId('path-template'),
      titleFallback: options.titleFallback || 'Untitled template',
    });
  }

  function normalizePathTemplateState(input = {}) {
    const source = sourceObject(input);
    const templates = Array.isArray(source.pathTemplates)
      ? source.pathTemplates.map((template, index) => normalizePathTemplate(template, { id: index === 0 ? DEFAULT_TEMPLATE_ID : undefined }))
      : [];
    const pathTemplates = templates.length ? templates : [createDefaultPathTemplate()];
    const activeTemplate = pathTemplates.find(template => template.id === source.activePathTemplateId) || pathTemplates[0];
    const activePath = activeTemplate.paths.find(path => path.id === source.activePathId) || activeTemplate.paths[0] || null;
    return {
      pathTemplates,
      activePathTemplateId: activeTemplate?.id || null,
      activePathId: activePath?.id || null,
    };
  }

  function createInitialPathTemplateState() {
    return normalizePathTemplateState({
      pathTemplates: [createDefaultPathTemplate()],
      activePathTemplateId: DEFAULT_TEMPLATE_ID,
      activePathId: DEFAULT_PATH_ID,
    });
  }

  function mapTemplate(state, templateId, updater) {
    const current = normalizePathTemplateState(state);
    let changed = false;
    const pathTemplates = current.pathTemplates.map((template) => {
      if (template.id !== templateId) return template;
      changed = true;
      return updater(template);
    });
    return changed
      ? normalizePathTemplateState({ ...current, pathTemplates })
      : current;
  }

  function addPathTemplate(state, input = {}) {
    const current = normalizePathTemplateState(state);
    const template = createPathTemplate(input);
    return normalizePathTemplateState({
      pathTemplates: [...current.pathTemplates, template],
      activePathTemplateId: template.id,
      activePathId: template.paths[0]?.id || null,
    });
  }

  function renamePathTemplate(state, templateId, title) {
    const current = normalizePathTemplateState(state);
    return mapTemplate(current, templateId, template => ({
      ...template,
      title: cleanString(title, template.title),
    }));
  }

  function deletePathTemplate(state, templateId) {
    const current = normalizePathTemplateState(state);
    const pathTemplates = current.pathTemplates.filter(template => template.id !== templateId);
    return normalizePathTemplateState({
      pathTemplates: pathTemplates.length ? pathTemplates : [createDefaultPathTemplate()],
      activePathTemplateId: current.activePathTemplateId === templateId ? null : current.activePathTemplateId,
      activePathId: current.activePathTemplateId === templateId ? null : current.activePathId,
    });
  }

  function addPath(state, templateId, input = {}) {
    const current = normalizePathTemplateState(state);
    let addedPath = null;
    const next = mapTemplate(current, templateId, (template) => {
      const nextOrder = template.paths.length
        ? Math.max(...template.paths.map(path => path.order)) + 1
        : 0;
      addedPath = createPath(input, { templateId: template.id, order: nextOrder });
      return { ...template, paths: [...template.paths, addedPath] };
    });
    return addedPath
      ? normalizePathTemplateState({ ...next, activePathTemplateId: templateId, activePathId: addedPath.id })
      : next;
  }

  function renamePath(state, templateId, pathId, name) {
    return mapTemplate(state, templateId, template => ({
      ...template,
      paths: template.paths.map(path => (
        path.id === pathId ? { ...path, name: cleanString(name, path.name) } : path
      )),
    }));
  }

  function updatePathStyle(state, templateId, pathId, style = {}) {
    const patch = sourceObject(style);
    return mapTemplate(state, templateId, template => ({
      ...template,
      paths: template.paths.map((path) => {
        if (path.id !== pathId) return path;
        return normalizePath({
          ...path,
          geometry: patch.geometry || path.geometry,
          stroke: { ...path.stroke, ...sourceObject(patch.stroke) },
          anchors: { ...path.anchors, ...sourceObject(patch.anchors) },
          takeoffRole: hasOwn(patch, 'takeoffRole') ? patch.takeoffRole : path.takeoffRole,
          wastePercent: hasOwn(patch, 'wastePercent') ? patch.wastePercent : path.wastePercent,
          multiplier: hasOwn(patch, 'multiplier') ? patch.multiplier : path.multiplier,
        }, { templateId: template.id, order: path.order });
      }),
    }));
  }

  function updatePathSettings(state, templateId, pathId, settings = {}) {
    const patch = sourceObject(settings);
    const stylePatch = sourceObject(patch.pathStyle);
    const strokePatch = sourceObject(stylePatch.stroke || patch.stroke);
    const anchorPatch = sourceObject(stylePatch.anchors || patch.anchors);
    const hasCategory = hasOwn(patch, 'pathCategoryId')
      || hasOwn(patch, 'pathCategoryName')
      || hasOwn(patch, 'categoryId')
      || hasOwn(patch, 'categoryName')
      || hasOwn(patch, 'pathCategory')
      || hasOwn(patch, 'category');
    return mapTemplate(state, templateId, template => ({
      ...template,
      paths: template.paths.map((path) => {
        if (path.id !== pathId) return path;
        const next = {
          ...path,
          name: hasOwn(patch, 'pathName') ? cleanString(patch.pathName, path.name) : path.name,
          geometry: patch.geometry || path.geometry,
          stroke: { ...path.stroke, ...strokePatch },
          anchors: { ...path.anchors, ...anchorPatch },
          takeoffRole: hasOwn(patch, 'takeoffRole') ? patch.takeoffRole : path.takeoffRole,
          wastePercent: hasOwn(patch, 'wastePercent') ? patch.wastePercent : path.wastePercent,
          multiplier: hasOwn(patch, 'multiplier') ? patch.multiplier : path.multiplier,
        };
        if (hasCategory) {
          delete next.pathCategoryId;
          delete next.pathCategoryName;
          delete next.pathCategory;
          delete next.categoryId;
          delete next.categoryName;
          delete next.category;
          const category = normalizePathCategory(patch);
          if (category.id) next.pathCategoryId = category.id;
          if (category.name) next.pathCategoryName = category.name;
        }
        return normalizePath(next, { templateId: template.id, order: path.order });
      }),
    }));
  }

  function deletePath(state, templateId, pathId) {
    const current = normalizePathTemplateState(state);
    let replacementPathId = current.activePathId;
    const next = mapTemplate(current, templateId, (template) => {
      const paths = template.paths.filter(path => path.id !== pathId);
      const nextPaths = paths.length ? paths : [createDefaultPath(template.id)];
      if (current.activePathTemplateId === template.id && current.activePathId === pathId) {
        replacementPathId = nextPaths[0]?.id || null;
      }
      return { ...template, paths: nextPaths };
    });
    return normalizePathTemplateState({
      ...next,
      activePathTemplateId: current.activePathTemplateId,
      activePathId: replacementPathId,
    });
  }

  function selectPathTemplate(state, templateId) {
    const current = normalizePathTemplateState(state);
    const template = current.pathTemplates.find(candidate => candidate.id === templateId);
    if (!template) return current;
    return normalizePathTemplateState({
      ...current,
      activePathTemplateId: template.id,
      activePathId: template.paths[0]?.id || null,
    });
  }

  function selectPath(state, templateId, pathId) {
    const current = normalizePathTemplateState(state);
    const template = current.pathTemplates.find(candidate => candidate.id === templateId);
    const path = template?.paths.find(candidate => candidate.id === pathId);
    if (!template || !path) return current;
    return normalizePathTemplateState({
      ...current,
      activePathTemplateId: template.id,
      activePathId: path.id,
    });
  }

  function activePathForState(state) {
    const current = normalizePathTemplateState(state);
    const template = current.pathTemplates.find(candidate => candidate.id === current.activePathTemplateId) || current.pathTemplates[0];
    return template?.paths.find(path => path.id === current.activePathId) || template?.paths[0] || null;
  }

  window.TakeoffPathTemplates = {
    DEFAULT_TEMPLATE_ID,
    DEFAULT_PATH_ID,
    createDefaultPath,
    createDefaultPathTemplate,
    createInitialPathTemplateState,
    createPath,
    createPathTemplate,
    normalizePath,
    normalizePathTemplate,
    normalizePathTemplateState,
    addPathTemplate,
    renamePathTemplate,
    deletePathTemplate,
    addPath,
    renamePath,
    updatePathStyle,
    updatePathSettings,
    deletePath,
    selectPathTemplate,
    selectPath,
    activePathForState,
    cloneValue,
    normalizeTakeoffRole,
    normalizeWastePercent,
    normalizeMultiplier,
  };
})();
