const { tiles, byId, portKey, connectionMap, openPorts, smartTileForPorts, pathForTile } = window.LineTiles;
const { occupiedFrame, exportArea, borderRect } = window.LineLayout;
const { snapCenter } = window.LineObstacles;
const { shapes: obstacleShapes, trackShapes } = window.LineObstacleTiles;
const { buildGraph, dijkstra, basicRoute, routeFromStart, trimRouteToNode, portNodeForHeading, analyzeClearance } = window.LinePathfinding;
const { createRobot, stepRobot } = window.LineRobotSimulation;

const DEFAULTS = {
  columns: 9, rows: 4, tileSizeCm: 25, lineWidthMm: 30, pathWidthCm: 23, curveRadiusCm: 12.5,
  tarpPreset: '4x8', tarpWidthCm: 243.84, tarpHeightCm: 121.92, safeMarginCm: 3,
  exportArea: 'tarp', borderEnabled: false, borderOffsetCm: 3, borderWidthCm: .5, borderColor: '#ffffff',
  backgroundColor: '#050608', backgroundPattern: 'none', backgroundImage: '', backgroundImageOpacity: 1, backgroundOverlayColor: '#000000', backgroundOverlayOpacity: 0,
  artSnapToGrid: false, artGridStepCm: 5,
  obstacleStepCm: 5, obstacleSizeCm: 15,
  obstacleBoxSizeCm: 12.5, obstacleCapSizeCm: 25 / 3, obstacleColor: '#ffcf5e',
  frameMode: 'grid',
  robotSizeCm: 20, robotPwm: 120, robotKp: .07, robotKd: .08, maxWheelSpeedCmS: 60, wheelbaseCm: 16, sensorSpanCm: 12, startHeading: 'E', finishHeading: 'E',
  shortcuts: { 1: 'straight-h', 2: 'straight-v', 3: 'curve-in-tr', 4: 'curve-in-br', 5: 'curve-in-bl', 6: 'curve-in-tl', 7: 'wave-up', 8: 'wave-down', 9: 'smart' },
  watermark: { enabled: false, position: 'bottom-right', dataUrl: '' }
};

let state = createState(DEFAULTS);
let selectedTileId = 'straight-h';
let paletteMode = 'basic';
let selectedLayerId = null;
let history = [];
let future = [];
let painting = false;
let lastPaintedIndex = -1;
let currentFileName = 'Untitled map';
let toastTimer;
let gridActionMode = 'place';
let activePage = 'map';
let viewZoom = 1;
let testZoom = 1;
let artZoom = 1;
let artPreviewMode = false;
let artPreviewUrl = null;
let panMode = false;
let obstacleMode = false;
let panDrag = null;
let artDrag = null;
let draggingLayerId = null;
let copiedLayer = null;
let pasteCount = 0;
const printFonts = {};
let editingCellIndex = null;
let simulation = { route: null, robot: null, progress: 0, running: false, lastTimestamp: null, animationFrame: null, clearance: null };

const $ = (selector) => document.querySelector(selector);
const elements = {
  mapPage: $('#map-page'), artPage: $('#art-page'), testPage: $('#test-page'), mapTab: $('#map-tab-button'), artTab: $('#art-tab-button'), labTab: $('#lab-tab-button'),
  palette: $('#tile-palette'), paletteEmpty: $('#palette-empty'), tileSearch: $('#tile-search-input'), tileGroup: $('#tile-group-input'), shortcutConfig: $('#shortcut-config'), quickBar: $('#quick-bar'), selectedTileLabel: $('#selected-tile-label'), robotFitNote: $('#robot-fit-note'),
  paletteBasicButton: $('#palette-basic-button'), paletteAdvancedButton: $('#palette-advanced-button'),
  mapGrid: $('#map-grid'), artGrid: $('#art-grid'), testGrid: $('#test-grid'), viewport: $('#map-viewport'), artViewport: $('#art-viewport'), testViewport: $('#test-viewport'),
  emptyMessage: $('#empty-message'), columnRuler: $('#column-ruler'), rowRuler: $('#row-ruler'),
  mapHeading: $('#map-heading'), physicalSize: $('#physical-size'), scaleSummary: $('#scale-summary'), marginSummary: $('#margin-summary'),
  documentStatus: $('#document-status'), connectionStatus: $('#connection-status'),
  summaryTarp: $('#summary-tarp'), summaryTrackArea: $('#summary-track-area'), summaryMargin: $('#summary-margin'), summaryPaths: $('#summary-paths'), summaryOpen: $('#summary-open'),
  columnsInput: $('#columns-input'), rowsInput: $('#rows-input'), tileSizeInput: $('#tile-size-input'), lineWidthInput: $('#line-width-input'), pathWidthInput: $('#path-width-input'), curveRadiusNote: $('#curve-radius-note'), cornerStyleInput: $('#corner-style-input'),
  tarpPresetInput: $('#tarp-preset-input'), tarpWidthInput: $('#tarp-width-input'), tarpHeightInput: $('#tarp-height-input'), safeMarginInput: $('#safe-margin-input'),
  borderEnabledInput: $('#border-enabled-input'), borderOffsetInput: $('#border-offset-input'), borderWidthInput: $('#border-width-input'), borderColorInput: $('#border-color-input'), exportMeasurementsNote: $('#export-measurements-note'),
  backgroundColorInput: $('#background-color-input'), backgroundPatternInput: $('#background-pattern-input'), backgroundImageButton: $('#background-image-button'), clearBackgroundImageButton: $('#clear-background-image-button'), backgroundImageInput: $('#background-image-input'),
  artBackgroundColorInput: $('#art-background-color-input'), artBackgroundImageButton: $('#art-background-image-button'), artClearBackgroundButton: $('#art-clear-background-button'), artBackgroundImageNote: $('#art-background-image-note'), artBackgroundImageOpacityInput: $('#art-background-image-opacity-input'), artBackgroundImageOpacityValue: $('#art-background-image-opacity-value'), artBackgroundOverlayColorInput: $('#art-background-overlay-color-input'), artBackgroundOverlayOpacityInput: $('#art-background-overlay-opacity-input'), artBackgroundOverlayOpacityValue: $('#art-background-overlay-opacity-value'),
  settingsForm: $('#settings-form'), setupBoardShape: $('#setup-board-shape'), setupPrintShape: $('#setup-print-shape'), setupBoardDimensions: $('#setup-board-dimensions'), setupPrintDimensions: $('#setup-print-dimensions'), setupFitMessage: $('#setup-fit-message'),
  obstacleStepInput: $('#obstacle-step-input'), obstacleSizeInput: $('#obstacle-size-input'), obstacleModeButton: $('#obstacle-mode-button'), obstacleExportButton: $('#obstacle-export-button'), obstacleClearButton: $('#obstacle-clear-button'), obstacleList: $('#obstacle-list'), obstacleToolInput: $('#obstacle-tool-input'), obstacleBoxSizeInput: $('#obstacle-box-size-input'), obstacleCapSizeInput: $('#obstacle-cap-size-input'), obstacleColorInput: $('#obstacle-color-input'),
  layerList: $('#layer-list'), layerCount: $('#layer-count'), layerEditor: $('#layer-editor'), layerEmptyProperties: $('#layer-empty-properties'), selectedLayerType: $('#selected-layer-type'), layerTextField: $('#layer-text-field'), layerFontFields: $('#layer-font-fields'), layerShapeFields: $('#layer-shape-fields'), layerCornerField: $('#layer-corner-field'), layerImageFields: $('#layer-image-fields'), layerFillField: $('#layer-fill-field'), layerFillLabel: $('#layer-fill-label'), layerNoFillField: $('#layer-no-fill-field'), layerNoFillInput: $('#layer-no-fill-input'),
  layerNameInput: $('#layer-name-input'), layerVisibleInput: $('#layer-visible-input'), layerUpButton: $('#layer-up-button'), layerDownButton: $('#layer-down-button'), layerCopyButton: $('#layer-copy-button'), layerPasteButton: $('#layer-paste-button'), layerTextInput: $('#layer-text-input'), layerXInput: $('#layer-x-input'), layerYInput: $('#layer-y-input'), layerWidthInput: $('#layer-width-input'), layerHeightInput: $('#layer-height-input'), layerFillInput: $('#layer-fill-input'), layerStrokeInput: $('#layer-stroke-input'), layerFontSizeInput: $('#layer-font-size-input'), layerZInput: $('#layer-z-input'),
  layerStrokeWidthInput: $('#layer-stroke-width-input'), layerCornerRadiusInput: $('#layer-corner-radius-input'), layerFontFamilyInput: $('#layer-font-family-input'), layerFontWeightInput: $('#layer-font-weight-input'), layerTextAlignInput: $('#layer-text-align-input'), layerLockAspectInput: $('#layer-lock-aspect-input'), layerRecolorInput: $('#layer-recolor-input'), layerTintInput: $('#layer-tint-input'), layerRotationInput: $('#layer-rotation-input'), layerOpacityInput: $('#layer-opacity-input'),
  addTextButton: $('#add-text-button'), addRectButton: $('#add-rect-button'), addSquareButton: $('#add-square-button'), addCircleButton: $('#add-circle-button'), addLineButton: $('#add-line-button'), addArrowButton: $('#add-arrow-button'), addLogoButton: $('#add-logo-button'), logoInput: $('#logo-input'), deleteLayerButton: $('#delete-layer-button'),
  simulationModeInput: $('#simulation-mode-input'), robotSizeInput: $('#robot-size-input'), robotSpeedInput: $('#robot-speed-input'), robotKpInput: $('#robot-kp-input'), robotKdInput: $('#robot-kd-input'), robotWheelSpeedInput: $('#robot-wheel-speed-input'), robotWheelbaseInput: $('#robot-wheelbase-input'), robotSensorSpanInput: $('#robot-sensor-span-input'), robotTelemetry: $('#robot-telemetry'), startHeadingInput: $('#start-heading-input'), finishHeadingInput: $('#finish-heading-input'), finishControls: $('#finish-controls'),
  setStartButton: $('#set-start-button'), setFinishButton: $('#set-finish-button'), planRouteButton: $('#plan-route-button'), runSimulationButton: $('#run-simulation-button'), pauseSimulationButton: $('#pause-simulation-button'), resetSimulationButton: $('#reset-simulation-button'), simulationStatus: $('#simulation-status'),
  testRouteMetric: $('#test-route-metric'), testClearanceMetric: $('#test-clearance-metric'), clearanceCard: $('#clearance-card'), clearanceBadge: $('#clearance-badge'), clearanceDetail: $('#clearance-detail'),
  zoomOutButton: $('#zoom-out-button'), zoomInButton: $('#zoom-in-button'), zoomLabelButton: $('#zoom-label-button'), centerButton: $('#center-button'), panButton: $('#pan-button'), toggleConfigButton: $('#toggle-config-button'), makerWorkspace: $('.maker-workspace'), settingsPanel: $('.settings-panel'),
  testZoomOutButton: $('#test-zoom-out-button'), testZoomInButton: $('#test-zoom-in-button'), testZoomLabelButton: $('#test-zoom-label-button'), testCenterButton: $('#test-center-button'),
  artZoomOutButton: $('#art-zoom-out-button'), artZoomInButton: $('#art-zoom-in-button'), artZoomLabelButton: $('#art-zoom-label-button'), artCenterButton: $('#art-center-button'), artPreviewButton: $('#art-preview-button'), artSnapGridInput: $('#art-snap-grid-input'), artGridStepInput: $('#art-grid-step-input'), artWorkspace: $('.art-workspace'), artPrintSize: $('#art-print-size'), artPrintImage: $('#art-print-image'), pngWidthInput: $('#png-width-input'), pngSizeNote: $('#png-size-note'), handoffSizeNote: $('#handoff-size-note'), artExportSvgButton: $('#art-export-svg-button'), artExportPngButton: $('#art-export-png-button'), artExportPdfButton: $('#art-export-pdf-button'), artExportTrackSvgButton: $('#art-export-track-svg-button'), artExportCanvaSvgButton: $('#art-export-canva-svg-button'),
  tileEditorDialog: $('#tile-editor-dialog'), tileEditorForm: $('#tile-editor-form'), tileEditorClose: $('#tile-editor-close'), tileEditorCancel: $('#tile-editor-cancel'), tileEditorRemove: $('#tile-editor-remove'), tileEditorTitle: $('#tile-editor-title'), tileEditorName: $('#tile-editor-name'), tileEditorCell: $('#tile-editor-cell'), tileEditorPreview: $('#tile-editor-preview'), tileCurveField: $('#tile-curve-field'), tileCurveInput: $('#tile-curve-input'), tileCurveLabel: $('#tile-curve-label'), tileCurveHelp: $('#tile-curve-help'),
  undoButton: $('#undo-button'), redoButton: $('#redo-button'), newButton: $('#new-button'), openButton: $('#open-button'), saveButton: $('#save-button'), exportButton: $('#export-button'), toast: $('#toast')
};

function createState(settings) {
  return {
    version: 4,
    ...DEFAULTS,
    ...settings,
    startIndex: null,
    finishIndex: null,
    layers: [],
    obstacles: [],
    obstacleCells: [],
    cellSettings: {},
    shortcuts: { ...DEFAULTS.shortcuts, ...(settings.shortcuts || {}) },
    watermark: { ...DEFAULTS.watermark, ...(settings.watermark || {}) },
    cells: Array(settings.columns * settings.rows).fill('empty'),
    modified: false
  };
}

function cloneState(source = state) {
  return { ...source, cells: [...source.cells], layers: source.layers.map((layer) => ({ ...layer })), obstacles: source.obstacles.map((obstacle) => ({ ...obstacle })), obstacleCells: [...source.obstacleCells], cellSettings: Object.fromEntries(Object.entries(source.cellSettings || {}).map(([key, value]) => [key, { ...value }])), shortcuts: { ...source.shortcuts }, watermark: { ...source.watermark } };
}

function isAdjustableCurve(tile) {
  return Boolean(tile && (tile.id.startsWith('curve-in-') || tile.id.startsWith('double-curve-') || tile.id.startsWith('wave-')));
}

function isObstaclePathTile(tile) { return tile?.id.startsWith('obstacle-box-') || tile?.id.startsWith('obstacle-half-') || ['obstacle-cap-left', 'obstacle-cap-right', 'obstacle-cap-top', 'obstacle-cap-bottom'].includes(tile?.id); }

function curveRatioForCell(index) {
  const tile = byId[state.cells[index]];
  if (tile?.id.startsWith('obstacle-box') || tile?.id.startsWith('obstacle-half-')) return (state.cellSettings[index]?.obstacleSizeCm ?? state.obstacleBoxSizeCm) / state.tileSizeCm;
  if (tile?.id.startsWith('obstacle-cap')) return (state.cellSettings[index]?.obstacleSizeCm ?? state.obstacleCapSizeCm) / state.tileSizeCm;
  const defaultCm = tile?.id.startsWith('wave-') ? state.tileSizeCm * .15 : state.tileSizeCm / 2;
  return (state.cellSettings[index]?.curveRadiusCm ?? defaultCm) / state.tileSizeCm;
}

function commit(mutator, options = {}) {
  invalidateSimulationPlan();
  history.push(cloneState());
  if (history.length > 100) history.shift();
  future = [];
  mutator();
  if (state.startIndex !== null && !byId[state.cells[state.startIndex]]?.path) state.startIndex = null;
  if (state.finishIndex !== null && !byId[state.cells[state.finishIndex]]?.path) state.finishIndex = null;
  state.modified = true;
  if (options.syncInputs) syncSettingsInputs();
  renderAll();
}

function columnLabel(index) {
  let label = '';
  let value = index + 1;
  while (value > 0) {
    value -= 1;
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26);
  }
  return label;
}

function tileSvg(tile) {
  if (!tile.path) return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M28 50 H72" stroke="#9299a2" stroke-width="4" stroke-dasharray="8 7" /></svg>';
  if (tile.brokenHalf || tile.brokenCenter) {
    const parts = splitTracePaths(tile);
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="path-line" style="stroke-width:9" d="${parts.solid}" /><path class="path-line" style="stroke-width:9;stroke-linecap:butt" stroke-dasharray="30 20" stroke-dashoffset="15" d="${parts.broken}" /></svg>`;
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="path-line" style="stroke-width:9${tile.dashed ? ';stroke-linecap:butt' : ''}"${tile.dashed ? ' stroke-dasharray="30 20" stroke-dashoffset="15"' : ''} d="${pathForTile(tile)}" /></svg>`;
}

function brokenHalfPaths(tile) {
  return {
    right: { solid: 'M 0 50 H 50', broken: 'M 50 50 H 100' },
    left: { solid: 'M 50 50 H 100', broken: 'M 0 50 H 50' },
    bottom: { solid: 'M 50 0 V 50', broken: 'M 50 50 V 100' },
    top: { solid: 'M 50 50 V 100', broken: 'M 50 0 V 50' }
  }[tile.brokenHalf];
}

function splitTracePaths(tile) {
  if (tile.brokenHalf) return brokenHalfPaths(tile);
  if (tile.brokenCenter) return { solid: byId[tile.routeTileIds[0]].path, broken: byId[tile.routeTileIds[1]].path };
  return null;
}

function initializePaletteGroups() {
  const previous = elements.tileGroup.value;
  const groups = [...new Set(tiles.filter(tileAvailableInPalette).map((tile) => tile.group))];
  elements.tileGroup.replaceChildren(new Option('All categories', 'all'), ...groups.map((group) => new Option(group, group)));
  elements.tileGroup.value = groups.includes(previous) ? previous : 'all';
}

function tileAvailableInPalette(tile) {
  return !tile.hidden && (paletteMode === 'advanced' || !['Junctions', 'Zigzags'].includes(tile.group));
}

function setPaletteMode(mode) {
  paletteMode = mode;
  elements.paletteBasicButton.classList.toggle('active', mode === 'basic');
  elements.paletteAdvancedButton.classList.toggle('active', mode === 'advanced');
  elements.paletteBasicButton.setAttribute('aria-pressed', String(mode === 'basic'));
  elements.paletteAdvancedButton.setAttribute('aria-pressed', String(mode === 'advanced'));
  initializePaletteGroups();
  renderPalette();
}

function renderPalette() {
  const query = elements.tileSearch.value.trim().toLowerCase();
  const selectedGroup = elements.tileGroup.value;
  const groupOrder = ['Utility', 'Essentials', 'Obstacle paths', 'Waves', 'Curves', 'Right angles', 'Diagonal paths', 'Zigzags', 'Junctions'];
  const visibleTiles = tiles.filter((tile) => tileAvailableInPalette(tile) && (selectedGroup === 'all' || tile.group === selectedGroup)
    && (!query || `${tile.name} ${tile.group} ${tile.subgroup || ''}`.toLowerCase().includes(query)));
  visibleTiles.sort((a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group));
  $('#tile-count').textContent = visibleTiles.length;
  elements.palette.replaceChildren();
  elements.paletteEmpty.hidden = visibleTiles.length > 0;
  let currentGroup = '';
  visibleTiles.forEach((tile) => {
    if (tile.group !== currentGroup) {
      currentGroup = tile.group;
      const heading = document.createElement('div');
      heading.className = 'tile-group-title';
      heading.textContent = currentGroup;
      elements.palette.append(heading);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `palette-tile${tile.id === selectedTileId ? ' selected' : ''}`;
    button.dataset.tileId = tile.id;
    button.draggable = true;
    button.setAttribute('role', 'listitem');
    button.setAttribute('aria-pressed', String(tile.id === selectedTileId));
    button.setAttribute('aria-label', `Select ${tile.name} tile`);
    button.innerHTML = `${tileSvg(tile)}<span>${tile.name}</span>`;
    button.addEventListener('click', () => selectTile(tile.id));
    button.addEventListener('dragstart', (event) => {
      event.dataTransfer.setData('text/plain', tile.id);
      event.dataTransfer.effectAllowed = 'copy';
    });
    elements.palette.append(button);
  });
}

function renderShortcuts() {
  const assignable = tiles.filter((tile) => !tile.hidden);
  elements.selectedTileLabel.textContent = `Quick picks · ${byId[selectedTileId]?.name || 'Choose a tile'}`;
  elements.quickBar.replaceChildren(...Array.from({ length: 9 }, (_, index) => {
    const key = String(index + 1);
    const tile = byId[state.shortcuts[key]] || byId.empty;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = tile.id === selectedTileId ? 'active' : '';
    button.title = `${key}: ${tile.name}`;
    button.innerHTML = `${tileSvg(tile)}<kbd>${key}</kbd>`;
    button.setAttribute('aria-label', `${key}: ${tile.name}`);
    button.addEventListener('click', () => selectTile(tile.id));
    return button;
  }));
  elements.shortcutConfig.replaceChildren(...Array.from({ length: 9 }, (_, index) => {
    const key = String(index + 1);
    const label = document.createElement('label');
    label.innerHTML = `<kbd>${key}</kbd>`;
    const select = document.createElement('select');
    assignable.forEach((tile) => select.append(new Option(tile.name, tile.id)));
    select.value = state.shortcuts[key];
    select.addEventListener('change', () => commit(() => { state.shortcuts[key] = select.value; }));
    label.append(select);
    return label;
  }));
}

function selectTile(tileId) {
  gridActionMode = 'place';
  selectedTileId = byId[tileId] ? tileId : 'empty';
  obstacleMode = false;
  renderAll();
  showToast(`${byId[selectedTileId].name} selected`);
}

function cellLabel(index, tileId) {
  const column = index % state.columns;
  const row = Math.floor(index / state.columns);
  return `${columnLabel(column)}${row + 1}: ${byId[tileId].name}`;
}

function printMargins() {
  const fullGridWidthCm = state.columns * state.tileSizeCm;
  const fullGridHeightCm = state.rows * state.tileSizeCm;
  const area = exportArea(state.columns, state.rows, state.tileSizeCm, state.tarpWidthCm, state.tarpHeightCm);
  const frame = occupiedFrame(state.cells, state.columns, state.rows, state.tileSizeCm, 'grid');
  const frameCenterX = (frame.minX + frame.maxX) / 2;
  const frameCenterY = (frame.minY + frame.maxY) / 2;
  const guideMinX = frameCenterX - state.tarpWidthCm / 2;
  const guideMinY = frameCenterY - state.tarpHeightCm / 2;
  const surfaceMinX = Math.min(0, guideMinX, frame.minX);
  const surfaceMinY = Math.min(0, guideMinY, frame.minY);
  const surfaceMaxX = Math.max(fullGridWidthCm, guideMinX + state.tarpWidthCm, frame.maxX);
  const surfaceMaxY = Math.max(fullGridHeightCm, guideMinY + state.tarpHeightCm, frame.maxY);
  return {
    frame,
    xCm: -surfaceMinX,
    yCm: -surfaceMinY,
    frameXCm: frame.minX - surfaceMinX,
    frameYCm: frame.minY - surfaceMinY,
    guideXCm: guideMinX - surfaceMinX,
    guideYCm: guideMinY - surfaceMinY,
    canvasWidthCm: surfaceMaxX - surfaceMinX,
    canvasHeightCm: surfaceMaxY - surfaceMinY,
    exportWidthCm: area.widthCm,
    exportHeightCm: area.heightCm,
    exportOffsetXCm: area.boardXCm,
    exportOffsetYCm: area.boardYCm,
    exportXCm: guideMinX - surfaceMinX,
    exportYCm: guideMinY - surfaceMinY,
    fullGridWidthCm,
    fullGridHeightCm
  };
}

function calculateLayout(viewport, zoom = viewZoom) {
  const availableWidth = Math.max(1, viewport.clientWidth - 44);
  const availableHeight = Math.max(1, viewport.clientHeight - 44);
  const margins = printMargins();
  const fitScale = Math.min(availableWidth / margins.canvasWidthCm, availableHeight / margins.canvasHeightCm);
  const pxPerCm = Math.max(.3, Math.min(4.2, fitScale * zoom));
  return {
    pxPerCm,
    cellSize: state.tileSizeCm * pxPerCm,
    tarpWidthPx: margins.canvasWidthCm * pxPerCm,
    tarpHeightPx: margins.canvasHeightCm * pxPerCm,
    offsetXPx: Math.max(0, margins.xCm * pxPerCm),
    offsetYPx: Math.max(0, margins.yCm * pxPerCm),
    gridRightPx: Math.max(0, (margins.canvasWidthCm - margins.xCm - margins.fullGridWidthCm) * pxPerCm),
    gridBottomPx: Math.max(0, (margins.canvasHeightCm - margins.yCm - margins.fullGridHeightCm) * pxPerCm),
    offsetUnitsX: margins.xCm / state.tileSizeCm * 100,
    offsetUnitsY: margins.yCm / state.tileSizeCm * 100,
    frameXPx: margins.frameXCm * pxPerCm,
    frameYPx: margins.frameYCm * pxPerCm,
    frameWidthPx: margins.frame.width * pxPerCm,
    frameHeightPx: margins.frame.height * pxPerCm,
    exportXPx: margins.exportXCm * pxPerCm,
    exportYPx: margins.exportYCm * pxPerCm,
    exportWidthPx: margins.exportWidthCm * pxPerCm,
    exportHeightPx: margins.exportHeightCm * pxPerCm,
    guideXPx: margins.guideXCm * pxPerCm,
    guideYPx: margins.guideYCm * pxPerCm,
    guideWidthPx: state.tarpWidthCm * pxPerCm,
    guideHeightPx: state.tarpHeightCm * pxPerCm,
    viewWidth: margins.canvasWidthCm / state.tileSizeCm * 100,
    viewHeight: margins.canvasHeightCm / state.tileSizeCm * 100
  };
}

function renderGrid(target, viewport, { interactive = false, simulationView = false } = {}) {
  const layout = calculateLayout(viewport, simulationView ? testZoom : viewZoom);
  const lineWidth = Math.min(50, Math.max(1, state.lineWidthMm / (state.tileSizeCm * 10) * 100));
  const open = openPorts(state.cells, state.columns);
  const connections = connectionMap(state.cells, state.columns);
  const openByIndex = new Map();
  const connectedByIndex = new Map();
  open.forEach(({ index, port }) => {
    if (!openByIndex.has(index)) openByIndex.set(index, []);
    openByIndex.get(index).push(port);
  });
  connections.forEach((matches) => {
    if (matches.length < 2) return;
    matches.forEach(({ index, port }) => {
      if (!connectedByIndex.has(index)) connectedByIndex.set(index, []);
      connectedByIndex.get(index).push(port);
    });
  });

  target.replaceChildren();
  target.className = `map-grid${simulationView ? ' test-grid' : ''}${state.backgroundPattern !== 'none' && !state.backgroundImage ? ` background-${state.backgroundPattern}` : ''}${gridActionMode !== 'place' && simulationView ? ' selecting-point' : ''}${panMode ? ' pan-active' : ''}`;
  target.style.setProperty('--columns', state.columns);
  target.style.setProperty('--rows', state.rows);
  target.style.setProperty('--cell-size', `${layout.cellSize}px`);
  target.style.setProperty('--line-width', lineWidth);
  target.style.setProperty('--join-size', `${Math.max(2, layout.cellSize * lineWidth / 100)}px`);
  target.style.width = `${layout.tarpWidthPx + 4}px`;
  target.style.height = `${layout.tarpHeightPx + 4}px`;
  target.style.padding = `${layout.offsetYPx}px ${layout.gridRightPx}px ${layout.gridBottomPx}px ${layout.offsetXPx}px`;
  target.style.backgroundColor = state.backgroundColor;
  target.style.backgroundImage = '';

  if (state.backgroundImage) {
    const photo = document.createElement('div');
    photo.className = 'map-background-layer';
    photo.style.backgroundImage = `url("${state.backgroundImage.replace(/"/g, '%22')}")`;
    photo.style.opacity = state.backgroundImageOpacity ?? 1;
    target.append(photo);
    if (state.backgroundOverlayOpacity > 0) {
      const overlay = document.createElement('div');
      overlay.className = 'map-background-layer';
      overlay.style.backgroundColor = state.backgroundOverlayColor || '#000000';
      overlay.style.opacity = state.backgroundOverlayOpacity;
      target.append(overlay);
    }
  }

  const guide = document.createElement('div');
  guide.className = 'grid-guide';
  guide.style.left = `${layout.offsetXPx}px`;
  guide.style.top = `${layout.offsetYPx}px`;
  guide.style.width = `${state.columns * layout.cellSize}px`;
  guide.style.height = `${state.rows * layout.cellSize}px`;
  target.append(guide);

  const printFrame = document.createElement('div');
  printFrame.className = 'print-frame-boundary';
  printFrame.style.left = `${layout.exportXPx}px`;
  printFrame.style.top = `${layout.exportYPx}px`;
  printFrame.style.width = `${layout.exportWidthPx}px`;
  printFrame.style.height = `${layout.exportHeightPx}px`;
  target.append(printFrame);

  if (state.borderEnabled) {
    const area = printMargins();
    const border = borderRect(area.exportWidthCm, area.exportHeightCm, state.borderOffsetCm, state.borderWidthCm);
    const borderElement = document.createElement('div');
    borderElement.className = 'printed-border';
    borderElement.style.left = `${(area.exportXCm + border.xCm - state.borderWidthCm / 2) * layout.pxPerCm}px`;
    borderElement.style.top = `${(area.exportYCm + border.yCm - state.borderWidthCm / 2) * layout.pxPerCm}px`;
    borderElement.style.width = `${(border.widthCm + state.borderWidthCm) * layout.pxPerCm}px`;
    borderElement.style.height = `${(border.heightCm + state.borderWidthCm) * layout.pxPerCm}px`;
    borderElement.style.border = `${state.borderWidthCm * layout.pxPerCm}px solid ${state.borderColor}`;
    target.append(borderElement);
  }

  state.cells.forEach((tileId, index) => {
    const tile = byId[tileId] || byId.empty;
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'map-cell';
    cell.dataset.index = index;
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', cellLabel(index, tile.id));
    if (index === state.startIndex) cell.append(createCourseBadge('start', 'S', state.startHeading));
    if (index === state.finishIndex) cell.append(createCourseBadge('finish', 'F', state.finishHeading));
    (connectedByIndex.get(index) || []).forEach(([x, y]) => cell.append(portMarker('connected-port', x, y)));
    (openByIndex.get(index) || []).forEach(([x, y]) => cell.append(portMarker('open-port', x, y)));
    if (interactive) {
      cell.addEventListener('pointerdown', (event) => beginPaint(event, index));
      cell.addEventListener('pointerenter', (event) => continuePaint(event, index));
      cell.addEventListener('contextmenu', (event) => { event.preventDefault(); openTileEditor(index); });
      cell.addEventListener('dragover', (event) => event.preventDefault());
      cell.addEventListener('drop', (event) => { event.preventDefault(); placeTile(index, event.dataTransfer.getData('text/plain')); });
    } else {
      cell.addEventListener('click', () => {
        if (gridActionMode === 'start' || gridActionMode === 'finish') setSimulationPoint(index, gridActionMode);
      });
    }
    cell.addEventListener('keydown', (event) => handleCellKeyboard(event, index, target, interactive));
    target.append(cell);
  });

  renderCourseArtwork(target, layout);
  renderObstacleTiles(target, layout);
  if (simulationView) renderTestArrows(target, layout);
  if (interactive) renderObstacleOverlay(target, layout);
  if (simulationView) renderSimulationOverlay(target, layout);

  const safe = document.createElement('div');
  safe.className = 'safe-boundary';
  const inset = state.safeMarginCm * layout.pxPerCm;
  safe.style.left = `${layout.guideXPx + inset}px`;
  safe.style.top = `${layout.guideYPx + inset}px`;
  safe.style.width = `${Math.max(0, layout.guideWidthPx - inset * 2)}px`;
  safe.style.height = `${Math.max(0, layout.guideHeightPx - inset * 2)}px`;
  target.append(safe);
  return layout;
}

function obstaclePoint(event, overlay, layout) {
  const rect = overlay.getBoundingClientRect();
  const margins = printMargins();
  return snapCenter((event.clientX - rect.left) / layout.pxPerCm, (event.clientY - rect.top) / layout.pxPerCm,
    state.obstacleStepCm, state.obstacleSizeCm, margins.exportWidthCm, margins.exportHeightCm);
}

function renderObstacleOverlay(target, layout) {
  if (!obstacleMode && !state.obstacles.length) return;
  const overlay = document.createElement('div');
  overlay.className = `obstacle-overlay${obstacleMode && elements.obstacleToolInput.value === 'location' ? ' placing placing-locations' : ''}`;
  overlay.style.left = `${layout.exportXPx}px`;
  overlay.style.top = `${layout.exportYPx}px`;
  overlay.style.width = `${layout.exportWidthPx}px`;
  overlay.style.height = `${layout.exportHeightPx}px`;
  overlay.style.setProperty('--obstacle-step', `${state.obstacleStepCm * layout.pxPerCm}px`);
  overlay.addEventListener('pointerdown', (event) => {
    if (!obstacleMode || event.button !== 0 || event.target !== overlay) return;
    event.preventDefault();
    if (elements.obstacleToolInput.value !== 'location') return;
    const point = obstaclePoint(event, overlay, layout);
    if (!point) { showToast('The obstacle footprint does not fit on this print surface.', true); return; }
    if (state.obstacles.some((item) => item.xCm === point.xCm && item.yCm === point.yCm)) { showToast('A location is already on this grid point.'); return; }
    const scrollLeft = elements.viewport.scrollLeft, scrollTop = elements.viewport.scrollTop;
    commit(() => { state.obstacles.push({ id: crypto.randomUUID(), ...point }); });
    elements.viewport.scrollLeft = scrollLeft; elements.viewport.scrollTop = scrollTop;
  });
  state.obstacles.forEach((obstacle, index) => {
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'obstacle-marker';
    marker.textContent = `O${index + 1}`;
    marker.title = `Possible obstacle ${index + 1}: ${obstacle.xCm} cm right, ${obstacle.yCm} cm down from print top-left`;
    marker.setAttribute('aria-label', marker.title);
    marker.style.left = `${obstacle.xCm * layout.pxPerCm}px`;
    marker.style.top = `${obstacle.yCm * layout.pxPerCm}px`;
    marker.style.width = marker.style.height = `${state.obstacleSizeCm * layout.pxPerCm}px`;
    marker.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      if (!obstacleMode || elements.obstacleToolInput.value !== 'location') return;
      commit(() => { state.obstacles = state.obstacles.filter((item) => item.id !== obstacle.id); });
    });
    marker.addEventListener('pointerdown', (event) => {
      if (!obstacleMode || elements.obstacleToolInput.value !== 'location' || event.button !== 0) return;
      event.preventDefault(); event.stopPropagation();
      overlay.setPointerCapture(event.pointerId);
      let next = { xCm: obstacle.xCm, yCm: obstacle.yCm };
      const move = (moving) => {
        const snapped = obstaclePoint(moving, overlay, layout);
        if (!snapped) return;
        next = snapped;
        marker.style.left = `${next.xCm * layout.pxPerCm}px`;
        marker.style.top = `${next.yCm * layout.pxPerCm}px`;
      };
      const end = () => {
        overlay.removeEventListener('pointermove', move);
        overlay.removeEventListener('pointerup', end);
        overlay.removeEventListener('pointercancel', end);
        if (next.xCm === obstacle.xCm && next.yCm === obstacle.yCm) return;
        const scrollLeft = elements.viewport.scrollLeft, scrollTop = elements.viewport.scrollTop;
        commit(() => { const item = state.obstacles.find((entry) => entry.id === obstacle.id); if (item) Object.assign(item, next); });
        elements.viewport.scrollLeft = scrollLeft; elements.viewport.scrollTop = scrollTop;
      };
      overlay.addEventListener('pointermove', move);
      overlay.addEventListener('pointerup', end);
      overlay.addEventListener('pointercancel', end);
    });
    overlay.append(marker);
  });
  target.append(overlay);
}

function renderObstacleList() {
  elements.obstacleList.replaceChildren();
  if (!state.obstacles.length) {
    const note = document.createElement('p');
    note.className = 'field-note';
    note.textContent = 'No possible locations marked yet.';
    elements.obstacleList.append(note);
  }
  state.obstacles.forEach((obstacle, index) => {
    const row = document.createElement('div');
    row.className = 'obstacle-row';
    const label = document.createElement('span');
    label.textContent = `O${index + 1} · X ${obstacle.xCm} cm · Y ${obstacle.yCm} cm`;
    const remove = document.createElement('button');
    remove.type = 'button'; remove.textContent = 'Remove'; remove.setAttribute('aria-label', `Remove obstacle location ${index + 1}`);
    remove.addEventListener('click', () => commit(() => { state.obstacles = state.obstacles.filter((item) => item.id !== obstacle.id); }));
    row.append(label, remove); elements.obstacleList.append(row);
  });
  elements.obstacleModeButton.classList.toggle('active', obstacleMode);
  elements.obstacleModeButton.setAttribute('aria-pressed', String(obstacleMode));
  elements.obstacleModeButton.textContent = obstacleMode ? 'Done placing' : 'Place on map';
  document.querySelectorAll('[data-obstacle-tool]').forEach((button) => {
    const active = button.dataset.obstacleTool === (obstacleMode ? elements.obstacleToolInput.value : 'track');
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  elements.obstacleClearButton.disabled = !state.obstacles.length;
  elements.obstacleExportButton.disabled = !state.obstacles.length;
}

function renderObstacleTiles(target, layout) {
  const shapes = obstacleShapes(state.obstacleCells, state.columns, state.tileSizeCm, state.obstacleBoxSizeCm, state.obstacleCapSizeCm);
  if (!shapes.length) return;
  const svg = svgElement('svg', { viewBox: `0 0 ${layout.viewWidth} ${layout.viewHeight}` });
  svg.classList.add('course-artwork', 'obstacle-artwork');
  const scale = 100 / state.tileSizeCm;
  const group = svgElement('g', { transform: `translate(${layout.offsetUnitsX} ${layout.offsetUnitsY}) scale(${scale})`, stroke: state.obstacleColor, 'stroke-width': Math.max(.2, state.lineWidthMm / 10), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  shapes.forEach((shape) => {
    shape.paths.forEach((path) => group.append(svgElement('path', { d: path })));
    if (shape.kind === 'box') group.append(svgElement('rect', { x: shape.x, y: shape.y, width: shape.width, height: shape.height, fill: state.backgroundColor }));
  });
  svg.append(group); target.append(svg);
}

function renderTestArrows(target, layout) {
  const arrows = state.layers.filter((layer) => layer.type === 'arrow' && layer.visible !== false);
  if (!arrows.length) return;
  const margins = printMargins();
  const svg = svgElement('svg', { viewBox: `0 0 ${margins.exportWidthCm * 10} ${margins.exportHeightCm * 10}`, 'aria-label': 'Print arrows' });
  svg.classList.add('test-artwork-arrows');
  svg.style.left = `${layout.exportXPx}px`;
  svg.style.top = `${layout.exportYPx}px`;
  svg.style.width = `${layout.exportWidthPx}px`;
  svg.style.height = `${layout.exportHeightPx}px`;
  arrows.forEach((layer) => {
    const x = layer.xCm * 10, y = layer.yCm * 10, width = layer.widthCm * 10, height = layer.heightCm * 10;
    const group = svgElement('g', { opacity: layer.opacity ?? 1, transform: `rotate(${layer.rotation || 0} ${x + width / 2} ${y + height / 2})` });
    group.append(svgElement('polygon', { points: `${x},${y} ${x + width},${y + height / 2} ${x},${y + height}`, fill: layer.fill, stroke: layer.stroke, 'stroke-width': (layer.strokeWidthCm ?? 0) * 10 }));
    svg.append(group);
  });
  target.append(svg);
}

function createCourseBadge(kind, label, heading) {
  const badge = document.createElement('span');
  badge.className = `course-point ${kind}`;
  badge.textContent = label;
  const arrow = document.createElement('span');
  arrow.className = 'direction-arrow';
  arrow.textContent = { N: '↑', NE: '↗', E: '→', SE: '↘', S: '↓', SW: '↙', W: '←', NW: '↖' }[heading] || '→';
  badge.append(arrow);
  return badge;
}

function portMarker(className, x, y) {
  const marker = document.createElement('span');
  marker.className = className;
  marker.style.left = `${x}%`;
  marker.style.top = `${y}%`;
  return marker;
}

function svgElement(name, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
  return element;
}

function renderCourseArtwork(target, layout) {
  const svg = svgElement('svg', { viewBox: `0 0 ${layout.viewWidth} ${layout.viewHeight}` });
  svg.classList.add('course-artwork');
  const bed = svgElement('g', { style: `stroke-width:${state.pathWidthCm / state.tileSizeCm * 100}` });
  bed.classList.add('track-bed');
  const lines = svgElement('g', { style: `stroke-width:${state.lineWidthMm / (state.tileSizeCm * 10) * 100}` });
  lines.classList.add('trace-lines');
  state.cells.forEach((tileId, index) => {
    const tile = byId[tileId];
    if (!tile?.path || tile.id.startsWith('obstacle-')) return;
    const column = index % state.columns;
    const row = Math.floor(index / state.columns);
    const transform = `translate(${layout.offsetUnitsX + column * 100} ${layout.offsetUnitsY + row * 100})`;
    bed.append(svgElement('path', { d: pathForTile(tile, curveRatioForCell(index)), transform }));
    if (tile.brokenHalf || tile.brokenCenter) {
      const parts = splitTracePaths(tile);
      lines.append(svgElement('path', { d: parts.solid, transform }));
      lines.append(svgElement('path', { d: parts.broken, transform, 'stroke-dasharray': '30 20', 'stroke-dashoffset': '15', 'stroke-linecap': 'butt' }));
    } else lines.append(svgElement('path', {
      d: pathForTile(tile, curveRatioForCell(index)), transform,
      ...(tile.dashed ? { 'stroke-dasharray': '30 20', 'stroke-dashoffset': '15', 'stroke-linecap': 'butt' } : {})
    }));
  });
  svg.append(bed, lines);
  const obstaclePaths = trackShapes(state.cells.map((id) => id.startsWith('obstacle-') && !['obstacle-box', 'obstacle-cap-h', 'obstacle-cap-v'].includes(id) ? id.slice('obstacle-'.length) : null), state.columns, state.tileSizeCm, state.obstacleBoxSizeCm, state.obstacleCapSizeCm, (index) => state.cellSettings[index]?.obstacleSizeCm)
    .concat(obstacleShapes(state.cells.map((id) => id === 'obstacle-box' ? 'box' : id === 'obstacle-cap-h' ? 'cap-h' : id === 'obstacle-cap-v' ? 'cap-v' : null), state.columns, state.tileSizeCm, state.obstacleBoxSizeCm, state.obstacleCapSizeCm));
  obstaclePaths.forEach((shape) => [bed, lines].forEach((group) => group.append(svgElement('path', {
    d: obstacleShapePath(shape, 100 / state.tileSizeCm, layout.offsetUnitsX, layout.offsetUnitsY)
  }))));
  target.append(svg);
}

function obstacleShapePath(shape, scale, offsetX, offsetY) {
  const x = (value) => offsetX + value * scale;
  const y = (value) => offsetY + value * scale;
  const lines = shape.paths.map((path) => {
    const match = path.match(/^M ([\d.]+) ([\d.]+) ([HV]) ([\d.]+)$/);
    if (!match) return '';
    const startX = Number(match[1]), startY = Number(match[2]), end = Number(match[4]);
    return `M ${x(startX)} ${y(startY)} L ${x(match[3] === 'H' ? end : startX)} ${y(match[3] === 'V' ? end : startY)}`;
  }).join(' ');
  const box = shape.kind === 'box' ? ` M ${x(shape.x)} ${y(shape.y)} L ${x(shape.x + shape.width)} ${y(shape.y)} L ${x(shape.x + shape.width)} ${y(shape.y + shape.height)} L ${x(shape.x)} ${y(shape.y + shape.height)} Z` : '';
  return `${lines}${box}`.trim();
}

function renderSimulationOverlay(target, layout) {
  if (simulation.route?.points?.length > 1) {
    const svg = svgElement('svg', { viewBox: `0 0 ${layout.viewWidth} ${layout.viewHeight}` });
    svg.classList.add('simulation-overlay');
    const polyline = svgElement('polyline', {
      points: simulation.route.points.map((point) => `${point.x + layout.offsetUnitsX},${point.y + layout.offsetUnitsY}`).join(' ')
    });
    polyline.classList.add('planned-route');
    svg.append(polyline);
    target.append(svg);
  }
  let pose = simulation.robot ? { x: simulation.robot.x / state.tileSizeCm * 100, y: simulation.robot.y / state.tileSizeCm * 100, angle: simulation.robot.heading * 180 / Math.PI } : startPose();
  if (!pose) return;
  const robot = document.createElement('div');
  robot.className = 'robot-marker';
  robot.innerHTML = '<span></span>';
  const robotPixels = Math.max(10, state.robotSizeCm * layout.pxPerCm);
  robot.style.width = `${robotPixels}px`;
  robot.style.height = `${robotPixels}px`;
  target.append(robot);
  positionRobot(pose, target, layout);
}

function startPose() {
  if (state.startIndex === null) return null;
  const graph = simulationGraph();
  const nodeId = graph.cellAnchors.get(state.startIndex);
  const point = graph.nodes.get(nodeId);
  const angle = { E: 0, SE: 45, S: 90, SW: 135, W: 180, NW: -135, N: -90, NE: -45 }[state.startHeading] || 0;
  return point ? { ...point, angle } : null;
}

function positionRobot(pose, target = elements.testGrid, layout = calculateLayout(elements.testViewport, testZoom)) {
  const robot = target.querySelector('.robot-marker');
  if (!robot || !pose) return;
  robot.style.left = `${layout.offsetXPx + pose.x / 100 * layout.cellSize}px`;
  robot.style.top = `${layout.offsetYPx + pose.y / 100 * layout.cellSize}px`;
  robot.style.transform = `translate(-50%, -50%) rotate(${pose.angle}deg)`;
}

function renderRulers(layout) {
  elements.columnRuler.style.gridTemplateColumns = `${layout.offsetXPx}px repeat(${state.columns}, ${layout.cellSize}px) ${layout.gridRightPx}px`;
  elements.columnRuler.style.width = `${layout.tarpWidthPx}px`;
  elements.columnRuler.replaceChildren(document.createElement('span'), ...Array.from({ length: state.columns }, (_, index) => {
    const span = document.createElement('span'); span.textContent = columnLabel(index); return span;
  }), document.createElement('span'));
  elements.rowRuler.style.gridTemplateRows = `${layout.offsetYPx}px repeat(${state.rows}, ${layout.cellSize}px) ${layout.gridBottomPx}px`;
  elements.rowRuler.style.height = `${layout.tarpHeightPx}px`;
  elements.rowRuler.replaceChildren(document.createElement('span'), ...Array.from({ length: state.rows }, (_, index) => {
    const span = document.createElement('span'); span.textContent = index + 1; return span;
  }), document.createElement('span'));
}

function renderMetrics(openCount) {
  const margins = printMargins();
  const trackWidthCm = margins.frame.width;
  const trackHeightCm = margins.frame.height;
  const selectedMarginX = (state.tarpWidthCm - trackWidthCm) / 2;
  const selectedMarginY = (state.tarpHeightCm - trackHeightCm) / 2;
  const pathCount = state.cells.filter((id) => id !== 'empty').length;
  const fits = selectedMarginX >= 0 && selectedMarginY >= 0;
  const roundUpHalf = (value) => Math.ceil(value * 2) / 2;
  const recommendedWidthFt = roundUpHalf(trackWidthCm / 30.48);
  const recommendedHeightFt = roundUpHalf(trackHeightCm / 30.48);
  elements.mapHeading.textContent = `${state.columns} × ${state.rows} tile board`;
  elements.physicalSize.textContent = `${margins.exportWidthCm.toFixed(1)} × ${margins.exportHeightCm.toFixed(1)} cm export`;
  elements.scaleSummary.textContent = `${state.tileSizeCm} cm tile · ${state.pathWidthCm} cm white path · R${state.tileSizeCm / 2} cm · full grid`;
  elements.marginSummary.textContent = fits ? `Inside print surface · ${(selectedMarginX / 30.48).toFixed(2)} ft sides · ${(selectedMarginY / 30.48).toFixed(2)} ft top/bottom` : 'Tiles outside the white print frame will be cropped from export';
  elements.summaryTarp.textContent = `${(state.tarpWidthCm / 30.48).toFixed(1)} × ${(state.tarpHeightCm / 30.48).toFixed(1)} ft`;
  elements.summaryTrackArea.textContent = `${(trackWidthCm / 30.48).toFixed(2)} × ${(trackHeightCm / 30.48).toFixed(2)} ft`;
  elements.summaryMargin.textContent = `${recommendedWidthFt.toFixed(1)} × ${recommendedHeightFt.toFixed(1)} ft`;
  elements.summaryPaths.textContent = pathCount;
  elements.summaryOpen.textContent = openCount;
  elements.emptyMessage.classList.toggle('hidden', pathCount > 0 || state.obstacleCells.some(Boolean) || state.obstacles.length > 0);
  elements.documentStatus.textContent = `${currentFileName} · ${state.modified ? 'Unsaved changes' : 'Saved'}`;
  elements.connectionStatus.className = `connection-status${!fits || openCount > 0 ? ' warning' : pathCount > 0 ? ' good' : ''}`;
  const statusText = elements.connectionStatus.querySelector('span:last-child');
  if (!fits) statusText.textContent = 'Tiles outside the selected print surface will be cropped';
  else if (pathCount === 0) statusText.textContent = 'No paths placed yet';
  else if (openCount > 0) statusText.textContent = `${openCount} open path end${openCount === 1 ? '' : 's'} to connect or use as start/finish`;
  else statusText.textContent = 'All path ports are connected';
  elements.undoButton.disabled = history.length === 0;
  elements.redoButton.disabled = future.length === 0;
  renderSetupPreview();
}

function renderSetupPreview() {
  const columns = Number(elements.columnsInput.value);
  const rows = Number(elements.rowsInput.value);
  const tileCm = Number(elements.tileSizeInput.value);
  const printWidthFt = Number(elements.tarpWidthInput.value);
  const printHeightFt = Number(elements.tarpHeightInput.value);
  const safeCm = Number(elements.safeMarginInput.value);
  const values = [columns, rows, tileCm, printWidthFt, printHeightFt];
  if (values.some((value) => !Number.isFinite(value) || value <= 0)) {
    elements.setupFitMessage.textContent = 'Enter positive sizes to preview the layout.';
    elements.setupFitMessage.dataset.fit = 'warning';
    return;
  }
  const boardWidth = columns * tileCm;
  const boardHeight = rows * tileCm;
  const printWidth = printWidthFt * 30.48;
  const printHeight = printHeightFt * 30.48;
  const scale = Math.min(196 / Math.max(boardWidth, printWidth), 90 / Math.max(boardHeight, printHeight));
  for (const [element, width, height] of [[elements.setupBoardShape, boardWidth, boardHeight], [elements.setupPrintShape, printWidth, printHeight]]) {
    element.style.width = `${Math.max(4, width * scale)}px`;
    element.style.height = `${Math.max(4, height * scale)}px`;
  }
  elements.setupBoardDimensions.textContent = `${Number(boardWidth.toFixed(1))} × ${Number(boardHeight.toFixed(1))} cm`;
  elements.setupPrintDimensions.textContent = `${printWidthFt} × ${printHeightFt} ft · ${Number(printWidth.toFixed(1))} × ${Number(printHeight.toFixed(1))} cm`;
  const overX = Math.max(0, (boardWidth - printWidth) / 2);
  const overY = Math.max(0, (boardHeight - printHeight) / 2);
  if (overX || overY) {
    elements.setupFitMessage.textContent = `Board extends past print edge: ${Number(overX.toFixed(1))} cm on each side and ${Number(overY.toFixed(1))} cm top/bottom. That part will be cropped.`;
    elements.setupFitMessage.dataset.fit = 'warning';
  } else {
    const clearanceX = (printWidth - boardWidth) / 2;
    const clearanceY = (printHeight - boardHeight) / 2;
    elements.setupFitMessage.textContent = Number.isFinite(safeCm) && (clearanceX < safeCm || clearanceY < safeCm)
      ? 'Board fits the print area, but some tiles cross the safe-edge guide.'
      : 'Board fits inside the print area. Export keeps the chosen print size.';
    elements.setupFitMessage.dataset.fit = clearanceX < safeCm || clearanceY < safeCm ? 'warning' : 'good';
  }
}

function layerStack() {
  return [...state.layers.filter((layer) => layer.z === 'above').reverse(), null, ...state.layers.filter((layer) => layer.z !== 'above').reverse()];
}

function clearLayerDropMarkers() {
  elements.layerList.querySelectorAll('.drop-before, .drop-after').forEach((item) => item.classList.remove('drop-before', 'drop-after'));
}

function reorderLayer(draggedId, targetId, after) {
  const order = layerStack().map((layer) => layer?.id || 'track');
  const original = order.join('|');
  const from = order.indexOf(draggedId);
  if (from < 0 || draggedId === targetId) return;
  order.splice(from, 1);
  const target = order.indexOf(targetId);
  if (target < 0) return;
  order.splice(target + (after ? 1 : 0), 0, draggedId);
  if (order.join('|') === original) return;
  commit(() => {
    const layers = new Map(state.layers.map((layer) => [layer.id, layer]));
    const track = order.indexOf('track');
    const below = order.slice(track + 1).reverse().map((id) => { const layer = layers.get(id); layer.z = 'below'; return layer; });
    const above = order.slice(0, track).reverse().map((id) => { const layer = layers.get(id); layer.z = 'above'; return layer; });
    state.layers = [...below, ...above];
  });
}

function layerDropTarget(row, targetId) {
  row.addEventListener('dragover', (event) => {
    if (!draggingLayerId || draggingLayerId === targetId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    clearLayerDropMarkers();
    row.classList.add(event.clientY < row.getBoundingClientRect().top + row.clientHeight / 2 ? 'drop-before' : 'drop-after');
  });
  row.addEventListener('dragleave', (event) => { if (!row.contains(event.relatedTarget)) row.classList.remove('drop-before', 'drop-after'); });
  row.addEventListener('drop', (event) => {
    event.preventDefault();
    event.stopPropagation();
    reorderLayer(draggingLayerId, targetId, event.clientY >= row.getBoundingClientRect().top + row.clientHeight / 2);
    draggingLayerId = null;
    clearLayerDropMarkers();
  });
}

function renderLayersPanel() {
  elements.layerCount.textContent = state.layers.length;
  const scrollTop = elements.layerList.scrollTop;
  const rows = layerStack().map((layer) => {
    const row = document.createElement('div');
    row.className = `layer-item${layer && selectedLayerId === layer.id ? ' selected' : ''}${layer?.visible === false ? ' muted' : ''}${layer ? '' : ' track-layer'}`;
    const grip = document.createElement('span');
    grip.className = 'layer-grip';
    grip.textContent = layer ? '⋮⋮' : '🔒';
    const thumb = document.createElement('span');
    thumb.className = 'layer-thumb';
    thumb.textContent = layer ? { text: 'T', rect: '▭', circle: '◯', line: '╱', arrow: '➜', image: '▧' }[layer.type] || '◆' : '⌁';
    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'layer-select';
    const name = document.createElement('strong');
    name.textContent = layer ? layer.name || (layer.type === 'image' ? 'Logo / image' : layer.type) : 'Track map';
    const detail = document.createElement('small');
    detail.textContent = layer ? `${layer.type === 'image' ? 'Image' : layer.type[0].toUpperCase() + layer.type.slice(1)} · ${layer.z === 'above' ? 'Above track' : 'Below track'}` : 'Locked base layer';
    select.append(name, detail);
    if (layer) {
      row.draggable = true;
      row.dataset.layerId = layer.id;
      select.addEventListener('click', () => { selectedLayerId = layer.id; renderLayersPanel(); renderArtPreview(); });
      row.addEventListener('dragstart', (event) => { draggingLayerId = layer.id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', layer.id); row.classList.add('dragging'); });
      row.addEventListener('dragend', () => { draggingLayerId = null; clearLayerDropMarkers(); row.classList.remove('dragging'); });
      const eye = document.createElement('button');
      eye.type = 'button';
      eye.className = 'layer-eye';
      eye.textContent = layer.visible === false ? '○' : '◉';
      eye.title = layer.visible === false ? 'Show layer' : 'Hide layer';
      eye.setAttribute('aria-label', eye.title);
      eye.addEventListener('click', () => commit(() => { layer.visible = layer.visible === false; }));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'layer-remove';
      remove.textContent = '×';
      remove.title = `Delete ${layer.name || layer.type}`;
      remove.setAttribute('aria-label', remove.title);
      remove.addEventListener('click', () => { selectedLayerId = layer.id; deleteSelectedLayer(); });
      row.append(grip, thumb, select, eye, remove);
    } else {
      select.disabled = true;
      row.append(grip, thumb, select);
    }
    layerDropTarget(row, layer?.id || 'track');
    return row;
  });
  elements.layerList.replaceChildren(...rows);
  elements.layerList.scrollTop = scrollTop;
  const layer = state.layers.find((item) => item.id === selectedLayerId);
  elements.layerEditor.hidden = !layer;
  elements.layerEmptyProperties.hidden = Boolean(layer);
  elements.selectedLayerType.textContent = layer ? layer.type.toUpperCase() : 'SELECT A LAYER';
  const stack = layerStack();
  const stackIndex = stack.indexOf(layer);
  elements.layerUpButton.disabled = !layer || stackIndex === 0;
  elements.layerDownButton.disabled = !layer || stackIndex === stack.length - 1;
  elements.layerCopyButton.disabled = !layer;
  elements.layerPasteButton.disabled = !copiedLayer;
  if (!layer) return;
  const isText = layer.type === 'text';
  const isImage = layer.type === 'image';
  const isLine = layer.type === 'line';
  elements.layerTextField.hidden = !isText;
  elements.layerFontFields.hidden = !isText;
  elements.layerShapeFields.hidden = isText || isImage;
  elements.layerCornerField.hidden = layer.type !== 'rect';
  elements.layerImageFields.hidden = !isImage;
  elements.layerFillField.hidden = isImage || isLine;
  elements.layerNoFillField.hidden = isText;
  elements.layerNameInput.value = layer.name || '';
  elements.layerVisibleInput.checked = layer.visible !== false;
  elements.layerTextInput.value = layer.text || '';
  elements.layerXInput.value = layer.xCm;
  elements.layerYInput.value = layer.yCm;
  elements.layerWidthInput.value = layer.widthCm;
  elements.layerHeightInput.value = layer.heightCm;
  elements.layerFillInput.value = layer.fill || '#ffffff';
  elements.layerNoFillInput.checked = layer.noFill === true;
  elements.layerFillInput.disabled = layer.noFill === true && !isText;
  elements.layerStrokeInput.value = layer.stroke || '#ffffff';
  elements.layerStrokeWidthInput.value = layer.strokeWidthCm ?? (isLine ? .5 : .2);
  elements.layerCornerRadiusInput.value = layer.cornerRadiusCm ?? 2;
  elements.layerFontSizeInput.value = layer.fontSizeCm || 4;
  elements.layerFontFamilyInput.querySelector('[data-saved-font]')?.remove();
  const fontFamily = layer.fontFamily === 'UniSansHeavyCAPS' ? 'Uni Sans Heavy CAPS' : layer.fontFamily || 'Arial';
  if (![...elements.layerFontFamilyInput.options].some((option) => option.value === fontFamily)) {
    const option = document.createElement('option');
    option.value = fontFamily;
    option.textContent = `${fontFamily} (saved font)`;
    option.dataset.savedFont = 'true';
    elements.layerFontFamilyInput.append(option);
  }
  elements.layerFontFamilyInput.value = fontFamily;
  elements.layerFontWeightInput.value = String(layer.fontWeight || 700);
  elements.layerTextAlignInput.value = layer.textAlign || 'start';
  elements.layerLockAspectInput.checked = layer.lockAspect !== false;
  elements.layerRecolorInput.checked = layer.recolor === true;
  elements.layerTintInput.value = layer.tint || '#ffffff';
  elements.layerRotationInput.value = layer.rotation || 0;
  elements.layerOpacityInput.value = Math.round((layer.opacity ?? 1) * 100);
  elements.layerZInput.value = layer.z || 'below';
}

function renderArtPreview() {
  if (activePage !== 'art') return;
  const margins = printMargins();
  const viewport = elements.artViewport;
  const fitScale = Math.min(Math.max(1, viewport.clientWidth - 50) / margins.exportWidthCm, Math.max(1, viewport.clientHeight - 50) / margins.exportHeightCm);
  const layout = { pxPerCm: fitScale * artZoom };
  elements.artGrid.style.width = `${margins.exportWidthCm * layout.pxPerCm}px`;
  elements.artGrid.style.height = `${margins.exportHeightCm * layout.pxPerCm}px`;
  elements.artGrid.classList.toggle('snap-grid', state.artSnapToGrid && !artPreviewMode);
  elements.artGrid.style.setProperty('--art-grid-step', `${state.artGridStepCm * layout.pxPerCm}px`);
  elements.artSnapGridInput.checked = state.artSnapToGrid;
  elements.artGridStepInput.value = String(state.artGridStepCm);
  elements.artGrid.replaceChildren(elements.artPrintImage);
  const previousUrl = artPreviewUrl;
  artPreviewUrl = URL.createObjectURL(new Blob([buildSvg(Math.min(4096, Math.max(1, Math.round(margins.exportWidthCm * layout.pxPerCm))))], { type: 'image/svg+xml' }));
  elements.artPrintImage.onload = elements.artPrintImage.onerror = () => { if (previousUrl) URL.revokeObjectURL(previousUrl); };
  elements.artPrintImage.src = artPreviewUrl;
  if (!artPreviewMode) state.layers.filter((layer) => layer.visible !== false).forEach((layer) => {
    const box = document.createElement('div');
    box.className = `art-layer-box${selectedLayerId === layer.id ? ' selected' : ''}`;
    box.style.left = `${layer.xCm * layout.pxPerCm}px`;
    box.style.top = `${layer.yCm * layout.pxPerCm}px`;
    box.style.width = `${Math.max(16, layer.widthCm * layout.pxPerCm)}px`;
    box.style.height = `${Math.max(16, layer.heightCm * layout.pxPerCm)}px`;
    box.style.transform = `rotate(${layer.rotation || 0}deg)`;
    box.title = `${layer.name}: drag to move; drag corner to resize`;
    const resize = document.createElement('span'); resize.className = 'art-resize-handle';
    const rotate = document.createElement('span'); rotate.className = 'art-rotate-handle';
    box.append(resize, rotate);
    box.addEventListener('pointerdown', (event) => beginArtDrag(event, layer, box, layout));
    elements.artGrid.append(box);
  });
  elements.artPrintSize.textContent = `${margins.exportWidthCm.toFixed(1)} × ${margins.exportHeightCm.toFixed(1)} cm print`;
  const widthIn = margins.exportWidthCm / 2.54, heightIn = margins.exportHeightCm / 2.54;
  const canvaScale = Math.min(8000 / margins.exportWidthCm, 3125 / margins.exportHeightCm);
  const canvaWidthPx = Math.floor(margins.exportWidthCm * canvaScale);
  const canvaHeightPx = Math.floor(margins.exportHeightCm * canvaScale);
  elements.handoffSizeNote.textContent = `Final print: ${widthIn.toFixed(2)} × ${heightIn.toFixed(2)} in. For Canva, create a ${canvaWidthPx} × ${canvaHeightPx} px canvas and stretch the uploaded map to its edges. Set the printer's final size to the inches above; Canva's pixels alone do not define physical size.`;
  elements.exportMeasurementsNote.textContent = `Tile ${state.tileSizeCm} cm · white path ${state.pathWidthCm} cm · black line ${state.lineWidthMm} mm${state.borderEnabled ? ` · border ${state.borderWidthCm} cm, ${state.borderOffsetCm} cm from edge` : ''}. Print at 100% scale; measure one tile on a proof before final production.`;
  elements.artZoomLabelButton.textContent = artZoom === 1 ? 'Fit' : `${Math.round(artZoom * 100)}%`;
  updatePngSizeNote();
}

function fitTextLayer(layer) {
  const fontSizeCm = layer.fontSizeCm || 4;
  const context = document.createElement('canvas').getContext('2d');
  context.font = `${layer.fontWeight || 700} ${fontSizeCm * 10}px "${(layer.fontFamily || 'Arial').replace(/"/g, '\\"')}"`;
  const lines = String(layer.text || '').split('\n');
  const face = printFontForLayer(layer);
  const widthCm = Math.max(...lines.map((line) => face ? face.getAdvanceWidth(line || ' ', fontSizeCm * 10) : context.measureText(line || ' ').width)) / 10 * 1.05 + .5;
  layer.widthCm = Math.max(layer.widthCm || 1, Math.ceil(widthCm * 10) / 10);
  layer.heightCm = Math.max(layer.heightCm || 1, Math.ceil(fontSizeCm * (1.15 + (lines.length - 1) * 1.2) * 10) / 10);
}

function printFontForLayer(layer) {
  if (layer.fontFamily === 'Arial') return printFonts[layer.fontWeight >= 700 ? 'ArialBold' : 'Arial'];
  if (layer.fontFamily === 'Roboto') return printFonts[layer.fontWeight >= 700 ? 'RobotoBold' : 'Roboto'];
  if (layer.fontFamily === 'Uni Sans Heavy CAPS' || layer.fontFamily === 'UniSansHeavyCAPS') return printFonts.UniSans;
  return null;
}

async function loadPrintFonts() {
  try {
    const sources = await window.lineTraceFiles.loadPrintFonts();
    for (const [name, base64] of Object.entries(sources)) {
      if (!base64) continue;
      const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
      printFonts[name] = window.opentype.parse(bytes.buffer);
    }
  } catch (error) { showToast(`Could not load print fonts: ${error.message}`, true); }
  renderArtPreview();
}

function beginArtDrag(event, layer, box, layout) {
  if (event.button !== 0) return;
  event.preventDefault();
  event.stopPropagation();
  selectedLayerId = layer.id;
  renderLayersPanel();
  elements.artGrid.querySelectorAll('.art-layer-box').forEach((item) => item.classList.toggle('selected', item === box));
  const bounds = box.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  artDrag = { id: layer.id, box, resize: event.target.classList.contains('art-resize-handle'), rotate: event.target.classList.contains('art-rotate-handle'), rotation: layer.rotation || 0, startAngle: Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180 / Math.PI, centerX, centerY, startX: event.clientX, startY: event.clientY, left: box.offsetLeft, top: box.offsetTop, xCm: layer.xCm, yCm: layer.yCm, widthCm: layer.widthCm, heightCm: layer.heightCm, fontSizeCm: layer.fontSizeCm || 4, pxPerCm: layout.pxPerCm };
  box.setPointerCapture(event.pointerId);
}

function artDragDelta(drag, event) {
  const x = (event.clientX - drag.startX) / drag.pxPerCm;
  const y = (event.clientY - drag.startY) / drag.pxPerCm;
  if (!drag.resize || !drag.rotation) return { x, y };
  const angle = drag.rotation * Math.PI / 180;
  return { x: x * Math.cos(angle) + y * Math.sin(angle), y: -x * Math.sin(angle) + y * Math.cos(angle) };
}

function moveArtDrag(event) {
  if (!artDrag) return;
  if (artDrag.rotate) {
    const angle = Math.atan2(event.clientY - artDrag.centerY, event.clientX - artDrag.centerX) * 180 / Math.PI;
    let rotation = ((artDrag.rotation + angle - artDrag.startAngle + 540) % 360) - 180;
    if (event.shiftKey || state.artSnapToGrid) rotation = Math.round(rotation / 15) * 15;
    artDrag.currentRotation = rotation;
    artDrag.box.style.transform = `rotate(${rotation}deg)`;
    return;
  }
  const { x: deltaX, y: deltaY } = artDragDelta(artDrag, event);
  if (artDrag.resize) {
    artDrag.box.style.width = `${Math.max(16, (artDrag.widthCm + deltaX) * artDrag.pxPerCm)}px`;
    const layer = state.layers.find((item) => item.id === artDrag.id);
    const height = layer?.type === 'image' && layer.lockAspect !== false ? Math.max(1, artDrag.heightCm * (artDrag.widthCm + deltaX) / artDrag.widthCm) : artDrag.heightCm + deltaY;
    artDrag.box.style.height = `${Math.max(16, height * artDrag.pxPerCm)}px`;
  } else {
    artDrag.box.style.left = `${artDrag.left + deltaX * artDrag.pxPerCm}px`;
    artDrag.box.style.top = `${artDrag.top + deltaY * artDrag.pxPerCm}px`;
  }
}

function endArtDrag(event) {
  if (!artDrag) return;
  const drag = artDrag;
  artDrag = null;
  if (drag.rotate) {
    if (drag.currentRotation === undefined || Math.abs(drag.currentRotation - drag.rotation) < .1) return;
    commit(() => { const layer = state.layers.find((item) => item.id === drag.id); if (layer) layer.rotation = drag.currentRotation; });
    return;
  }
  const { x: deltaX, y: deltaY } = artDragDelta(drag, event);
  if (Math.abs(deltaX) < .01 && Math.abs(deltaY) < .01) return;
  commit(() => {
    const layer = state.layers.find((item) => item.id === drag.id);
    if (!layer) return;
    if (drag.resize) {
      layer.widthCm = Math.max(1, snapArtCm(drag.widthCm + deltaX));
      layer.heightCm = layer.type === 'image' && layer.lockAspect !== false
        ? Math.max(1, Math.round(drag.heightCm * layer.widthCm / drag.widthCm * 10) / 10)
        : Math.max(layer.type === 'line' ? 0 : 1, snapArtCm(drag.heightCm + deltaY));
      if (layer.type === 'text' && drag.heightCm > 0) layer.fontSizeCm = Math.max(.5, Math.min(50, Math.round(drag.fontSizeCm * layer.heightCm / drag.heightCm * 10) / 10));
    } else {
      layer.xCm = snapLayerPosition(layer, 'x', drag.xCm + deltaX);
      layer.yCm = snapLayerPosition(layer, 'y', drag.yCm + deltaY);
    }
  });
}

function renderAll() {
  const openCount = openPorts(state.cells, state.columns).length;
  const layout = renderGrid(elements.mapGrid, elements.viewport, { interactive: true });
  renderRulers(layout);
  renderMetrics(openCount);
  renderPalette();
  renderShortcuts();
  renderObstacleList();
  renderLayersPanel();
  renderArtPreview();
  syncBackgroundInputs();
  updateRobotFitNote();
  if (activePage === 'lab') renderGrid(elements.testGrid, elements.testViewport, { simulationView: true });
  updateSimulationControls();
  elements.zoomLabelButton.textContent = viewZoom === 1 ? 'Fit' : `${Math.round(viewZoom * 100)}%`;
  elements.testZoomLabelButton.textContent = testZoom === 1 ? 'Fit' : `${Math.round(testZoom * 100)}%`;
  elements.panButton.classList.toggle('active', panMode);
  elements.panButton.setAttribute('aria-pressed', String(panMode));
}

function updateRobotFitNote() {
  const pathWidth = Number(elements.pathWidthInput.value) || state.pathWidthCm;
  const sideRoom = (pathWidth - state.robotSizeCm) / 2;
  elements.robotFitNote.textContent = sideRoom > 0 ? `${state.robotSizeCm} cm robot: ${sideRoom.toFixed(1)} cm of white path per side on a straight. Test turns physically.` : `${state.robotSizeCm} cm robot is wider than this white path. Increase path width or reduce robot size.`;
  elements.robotFitNote.classList.toggle('tight', sideRoom < 2);
}

function syncBackgroundInputs() {
  elements.backgroundColorInput.value = state.backgroundColor;
  elements.artBackgroundColorInput.value = state.backgroundColor;
  elements.artBackgroundImageNote.textContent = state.backgroundImage ? 'Image background active' : 'Color background active';
  elements.artClearBackgroundButton.disabled = !state.backgroundImage;
  elements.artBackgroundImageOpacityInput.disabled = !state.backgroundImage;
  elements.artBackgroundImageOpacityInput.value = Math.round((state.backgroundImageOpacity ?? 1) * 100);
  elements.artBackgroundImageOpacityValue.value = `${elements.artBackgroundImageOpacityInput.value}%`;
  elements.artBackgroundOverlayColorInput.disabled = !state.backgroundImage;
  elements.artBackgroundOverlayColorInput.value = state.backgroundOverlayColor || '#000000';
  elements.artBackgroundOverlayOpacityInput.disabled = !state.backgroundImage;
  elements.artBackgroundOverlayOpacityInput.value = Math.round((state.backgroundOverlayOpacity ?? 0) * 100);
  elements.artBackgroundOverlayOpacityValue.value = `${elements.artBackgroundOverlayOpacityInput.value}%`;
}

function setActivePage(page) {
  activePage = page;
  const showMap = page === 'map';
  const showArt = page === 'art';
  elements.mapPage.hidden = !showMap;
  elements.artPage.hidden = !showArt;
  elements.testPage.hidden = page !== 'lab';
  elements.mapTab.classList.toggle('active', showMap);
  elements.artTab.classList.toggle('active', showArt);
  elements.labTab.classList.toggle('active', page === 'lab');
  elements.mapTab.setAttribute('aria-selected', String(showMap));
  elements.artTab.setAttribute('aria-selected', String(showArt));
  elements.labTab.setAttribute('aria-selected', String(page === 'lab'));
  gridActionMode = 'place';
  requestAnimationFrame(renderAll);
}

function setArtPreviewMode(enabled) {
  artPreviewMode = enabled;
  elements.artWorkspace.classList.toggle('preview-mode', enabled);
  elements.artPreviewButton.textContent = enabled ? 'Exit preview' : 'Preview';
  elements.artPreviewButton.setAttribute('aria-pressed', String(enabled));
  requestAnimationFrame(renderArtPreview);
}

function setSimulationStatus(title, detail, variant = '') {
  elements.simulationStatus.className = `simulation-status${variant ? ` ${variant}` : ''}`;
  elements.simulationStatus.querySelector('strong').textContent = title;
  elements.simulationStatus.querySelector('span').textContent = detail;
}

function setGridActionMode(mode) {
  gridActionMode = mode;
  elements.setStartButton.classList.toggle('active', mode === 'start');
  elements.setFinishButton.classList.toggle('active', mode === 'finish');
  renderGrid(elements.testGrid, elements.testViewport, { simulationView: true });
  if (mode === 'start') showToast('Choose the tile containing the start marker');
  if (mode === 'finish') showToast('Choose the finish tile');
}

function setSimulationPoint(index, type) {
  if (!byId[state.cells[index]]?.path) {
    showToast('Choose a cell that contains a path.', true);
    return;
  }
  commit(() => {
    if (type === 'start') state.startIndex = index;
    else state.finishIndex = index;
  });
  gridActionMode = 'place';
  showToast(`${type === 'start' ? 'Start' : 'Finish'} set at ${cellLabel(index, state.cells[index]).split(':')[0]}`);
}

function simulationGraph() {
  return buildGraph(state.cells, state.columns, byId, {
    curveRadiusRatio: .5,
    curveRadiusRatioForCell: (index) => curveRatioForCell(index)
  });
}

function planSimulationRoute(announce = true) {
  const graph = simulationGraph();
  if (state.startIndex === null) {
    setSimulationStatus('Start point required', 'Choose a start tile and its heading first.', 'error');
    return false;
  }
  const startId = portNodeForHeading(state.startIndex, state.columns, state.startHeading, 'entry');
  if (!graph.nodes.has(startId)) {
    setSimulationStatus('Start heading does not match', `The selected tile has no entry port for heading ${state.startHeading}. Choose another heading or tile.`, 'error');
    return false;
  }

  let route;
  if (elements.simulationModeInput.value === 'advanced') {
    if (state.finishIndex === null) {
      setSimulationStatus('Finish point required', 'Advanced planning needs both a start and finish tile.', 'error');
      return false;
    }
    const finishId = portNodeForHeading(state.finishIndex, state.columns, state.finishHeading, 'exit');
    if (!graph.nodes.has(finishId)) {
      setSimulationStatus('Finish heading does not match', `The selected tile has no exit port for heading ${state.finishHeading}.`, 'error');
      return false;
    }
    route = dijkstra(graph, startId, finishId);
  } else {
    route = routeFromStart ? routeFromStart(graph, startId) : basicRoute(graph, startId);
  }
  if (!route || route.points.length < 2 || route.distance <= 0) {
    setSimulationStatus('No connected route', 'Check the heading, connected seams and amber open ends.', 'error');
    return false;
  }

  route = trimRouteToNode(route, graph.cellAnchors.get(state.startIndex));
  stopSimulation(false);
  simulation.route = route;
  simulation.progress = 0;
  simulation.robot = createRobot(route.points, state.tileSizeCm);
  simulation.clearance = analyzeClearance(graph, route, state.robotSizeCm, state.tileSizeCm, state.lineWidthMm);
  const distanceCm = route.distance / 100 * state.tileSizeCm;
  const estimatedSpeed = state.robotPwm / 255 * state.maxWheelSpeedCmS;
  setSimulationStatus('Route ready', `${distanceCm.toFixed(1)} cm · ${estimatedSpeed > 0 ? `about ${(distanceCm / estimatedSpeed).toFixed(1)} s on a straight at ${state.robotPwm} PWM` : 'set base speed above 0 to move'}`, 'success');
  elements.testRouteMetric.textContent = `${distanceCm.toFixed(1)} cm route`;
  renderClearance();
  renderGrid(elements.testGrid, elements.testViewport, { simulationView: true });
  if (announce) showToast(elements.simulationModeInput.value === 'advanced' ? 'Shortest route calculated' : 'Basic course direction confirmed');
  return true;
}

function renderClearance() {
  const result = simulation.clearance;
  if (!result) {
    elements.clearanceCard.className = 'clearance-card neutral';
    elements.clearanceBadge.textContent = 'WAITING';
    elements.clearanceDetail.textContent = 'Plan a route to check whether the robot footprint reaches an unrelated line.';
    elements.testClearanceMetric.textContent = 'Clearance not checked';
    return;
  }
  if (!Number.isFinite(result.minClearanceCm)) {
    elements.clearanceCard.className = 'clearance-card safe';
    elements.clearanceBadge.textContent = 'CLEAR';
    elements.clearanceDetail.textContent = 'No unrelated line segments are near the planned route.';
    elements.testClearanceMetric.textContent = 'No nearby lines';
    return;
  }
  elements.clearanceCard.className = `clearance-card ${result.safe ? 'safe' : 'unsafe'}`;
  elements.clearanceBadge.textContent = result.safe ? 'PASS' : 'CHECK MAP';
  elements.clearanceDetail.textContent = `Nearest unrelated line: ${result.minClearanceCm.toFixed(1)} cm. Conservative robot clearance required: ${result.requiredCm.toFixed(1)} cm.`;
  elements.testClearanceMetric.textContent = `${result.minClearanceCm.toFixed(1)} cm clearance · ${result.safe ? 'pass' : 'risk'}`;
}

function stopSimulation(resetTimestamp = true) {
  if (simulation.animationFrame) cancelAnimationFrame(simulation.animationFrame);
  simulation.animationFrame = null;
  simulation.running = false;
  if (resetTimestamp) simulation.lastTimestamp = null;
  updateSimulationControls();
}

function invalidateSimulationPlan() {
  stopSimulation();
  simulation.route = null;
  simulation.robot = null;
  simulation.progress = 0;
  simulation.clearance = null;
  elements.robotTelemetry.textContent = 'L 0 · R 0 PWM · line error 0';
  if (elements.testRouteMetric) elements.testRouteMetric.textContent = 'No route planned';
  if (elements.clearanceCard) renderClearance();
}

function updateSimulationControls() {
  const advanced = elements.simulationModeInput.value === 'advanced';
  elements.finishControls.hidden = !advanced;
  elements.setFinishButton.disabled = !advanced;
  elements.planRouteButton.disabled = state.startIndex === null || (advanced && state.finishIndex === null);
  elements.runSimulationButton.disabled = state.startIndex === null || simulation.running;
  elements.pauseSimulationButton.disabled = !simulation.running;
  elements.setStartButton.classList.toggle('active', gridActionMode === 'start');
  elements.setFinishButton.classList.toggle('active', gridActionMode === 'finish');
}

function animateSimulation(timestamp) {
  if (!simulation.running || !simulation.route || !simulation.robot) return;
  if (simulation.lastTimestamp === null) simulation.lastTimestamp = timestamp;
  const elapsed = Math.min(.1, (timestamp - simulation.lastTimestamp) / 1000);
  simulation.lastTimestamp = timestamp;
  const config = { pwm: state.robotPwm, kp: state.robotKp, kd: state.robotKd, maxWheelSpeedCmS: state.maxWheelSpeedCmS, wheelbaseCm: state.wheelbaseCm, sensorSpanCm: state.sensorSpanCm, robotSizeCm: state.robotSizeCm, pathWidthCm: state.pathWidthCm };
  const steps = Math.max(1, Math.ceil(elapsed / .02));
  for (let step = 0; step < steps; step += 1) stepRobot(simulation.robot, config, elapsed / steps);
  simulation.progress = simulation.robot.progressCm / state.tileSizeCm * 100;
  positionRobot({ x: simulation.robot.x / state.tileSizeCm * 100, y: simulation.robot.y / state.tileSizeCm * 100, angle: simulation.robot.heading * 180 / Math.PI });
  elements.robotTelemetry.textContent = `L ${simulation.robot.leftPwm} · R ${simulation.robot.rightPwm} PWM · line error ${Math.round(simulation.robot.error)} · offset ${simulation.robot.lateralCm.toFixed(1)} cm`;
  if (simulation.robot.lineLost) {
    stopSimulation();
    setSimulationStatus('Line lost in preview', `Sensor estimate reached ${simulation.robot.lateralCm.toFixed(1)} cm from the planned line. Try lower speed or different gains.`, 'error');
    return;
  }
  if (simulation.robot.complete) {
    stopSimulation();
    setSimulationStatus('Test run complete', `PD preview reached the end. Clearance result: ${simulation.clearance?.safe === false ? 'review the nearby line warning' : 'pass'}.`, 'success');
    return;
  }
  simulation.animationFrame = requestAnimationFrame(animateSimulation);
}

function runSimulation() {
  if (!simulation.route && !planSimulationRoute(false)) return;
  if (!simulation.robot || simulation.robot.complete || simulation.robot.lineLost) {
    simulation.robot = createRobot(simulation.route.points, state.tileSizeCm);
    simulation.progress = 0;
  }
  simulation.running = true;
  simulation.lastTimestamp = null;
  updateSimulationControls();
  setSimulationStatus('Robot running', 'Applying the Nano-style kP and kD wheel corrections.', 'success');
  simulation.animationFrame = requestAnimationFrame(animateSimulation);
}

function pauseSimulation() { stopSimulation(); setSimulationStatus('Simulation paused', 'Press Run to continue from the current position.'); }

function resetSimulation() {
  stopSimulation();
  simulation.progress = 0;
  simulation.robot = simulation.route ? createRobot(simulation.route.points, state.tileSizeCm) : null;
  elements.robotTelemetry.textContent = 'L 0 · R 0 PWM · line error 0';
  if (activePage === 'lab') renderGrid(elements.testGrid, elements.testViewport, { simulationView: true });
  setSimulationStatus(simulation.route ? 'Robot reset' : 'Select a start tile', simulation.route ? 'The planned route is ready to run again.' : 'The heading tells the planner which port the robot enters from.');
}

function updateTileEditorPreview() {
  if (editingCellIndex === null) return;
  const tile = byId[state.cells[editingCellIndex]];
  if (!tile?.path) return;
  const radius = (isAdjustableCurve(tile) || isObstaclePathTile(tile)) ? Number(elements.tileCurveInput.value) / state.tileSizeCm : .5;
  elements.tileEditorPreview.innerHTML = tile.brokenCenter ? tileSvg(tile) : `<svg viewBox="0 0 100 100"><path d="${pathForTile(tile, radius)}" /></svg>`;
}

function openTileEditor(index) {
  const tile = byId[state.cells[index]];
  if (!tile?.path) { showToast('Place a tile before opening its settings.', true); return; }
  editingCellIndex = index;
  elements.tileEditorTitle.textContent = `Edit ${columnLabel(index % state.columns)}${Math.floor(index / state.columns) + 1}`;
  elements.tileEditorName.textContent = tile.name;
  const obstaclePath = isObstaclePathTile(tile);
  const adjustable = isAdjustableCurve(tile) || obstaclePath;
  const isWave = tile.id.startsWith('wave-');
  elements.tileCurveField.hidden = !adjustable;
  elements.tileCurveHelp.hidden = !adjustable;
  const boxPath = tile.id.startsWith('obstacle-box') || tile.id.startsWith('obstacle-half-');
  const defaultSize = obstaclePath ? (boxPath ? state.obstacleBoxSizeCm : state.obstacleCapSizeCm) : isWave ? state.tileSizeCm * .15 : state.tileSizeCm / 2;
  elements.tileCurveLabel.textContent = obstaclePath ? (boxPath ? 'Box size' : 'T cap length') : isWave ? 'Bend depth' : 'Curve radius';
  elements.tileCurveInput.max = String(obstaclePath ? state.tileSizeCm : state.tileSizeCm / 2);
  elements.tileCurveInput.value = String(obstaclePath ? state.cellSettings[index]?.obstacleSizeCm ?? defaultSize : state.cellSettings[index]?.curveRadiusCm ?? defaultSize);
  elements.tileCurveHelp.textContent = obstaclePath ? `Maximum ${state.tileSizeCm} cm (the full tile). Adjacent boxes of the same size join.` : `Maximum ${state.tileSizeCm / 2} cm (half this tile). ${isWave ? 'Smaller values make a gentler bend.' : 'Smaller values tighten the corner.'}`;
  elements.tileEditorCell.textContent = adjustable ? `Default: ${Number(defaultSize.toFixed(2))} cm` : 'Right-click a tile to inspect or remove it.';
  updateTileEditorPreview();
  elements.tileEditorDialog.showModal();
  requestAnimationFrame(() => elements.tileEditorRemove.focus());
}

function closeTileEditor() {
  if (elements.tileEditorDialog.open) elements.tileEditorDialog.close();
  editingCellIndex = null;
}

function applyTileEditor(event) {
  event.preventDefault();
  if (editingCellIndex !== null && isObstaclePathTile(byId[state.cells[editingCellIndex]])) {
    try {
      const size = validatedNumber(elements.tileCurveInput, 1, state.tileSizeCm, 'Obstacle path size');
      const index = editingCellIndex;
      commit(() => { state.cellSettings[index] = { obstacleSizeCm: size }; });
    } catch (error) { showToast(error.message, true); return; }
  }
  if (editingCellIndex !== null && isAdjustableCurve(byId[state.cells[editingCellIndex]])) {
    try {
      const radius = validatedNumber(elements.tileCurveInput, 1, state.tileSizeCm / 2, 'Curve value');
      const index = editingCellIndex;
      commit(() => { state.cellSettings[index] = { curveRadiusCm: radius }; });
    } catch (error) { showToast(error.message, true); return; }
  }
  closeTileEditor();
}

function removeEditedTile() {
  if (editingCellIndex === null) return;
  const index = editingCellIndex;
  commit(() => { state.cells[index] = 'empty'; delete state.cellSettings[index]; });
  closeTileEditor();
  showToast('Tile removed');
}

function beginPaint(event, index) {
  if (event.button !== 0 || panMode) return;
  event.preventDefault();
  painting = true;
  lastPaintedIndex = -1;
  if (obstacleMode && elements.obstacleToolInput.value !== 'location') placeObstacleTile(index);
  else if (!obstacleMode) placeTile(index, selectedTileId);
}

function continuePaint(event, index) {
  if (panMode || !painting || event.buttons !== 1) return;
  if (obstacleMode && elements.obstacleToolInput.value !== 'location') placeObstacleTile(index);
  else if (!obstacleMode) placeTile(index, selectedTileId);
}

function placeObstacleTile(index) {
  const kind = elements.obstacleToolInput.value;
  const value = kind === 'erase' ? null : kind;
  if (index === lastPaintedIndex || state.obstacleCells[index] === value) return;
  lastPaintedIndex = index;
  const scrollLeft = elements.viewport.scrollLeft, scrollTop = elements.viewport.scrollTop;
  commit(() => { state.obstacleCells[index] = value; });
  elements.viewport.scrollLeft = scrollLeft; elements.viewport.scrollTop = scrollTop;
}

window.addEventListener('pointerup', () => { painting = false; lastPaintedIndex = -1; });

function placeTile(index, tileId) {
  if (tileId === 'smart') { smartConnect(index); return; }
  if (!byId[tileId] || index === lastPaintedIndex || state.cells[index] === tileId) return;
  lastPaintedIndex = index;
  const scrollLeft = elements.viewport.scrollLeft, scrollTop = elements.viewport.scrollTop;
  commit(() => { state.cells[index] = tileId; delete state.cellSettings[index]; });
  elements.viewport.scrollLeft = scrollLeft;
  elements.viewport.scrollTop = scrollTop;
}

function smartConnect(index) {
  if (index === lastPaintedIndex) return;
  lastPaintedIndex = index;
  const possiblePorts = [[50,0],[100,0],[100,50],[100,100],[50,100],[0,100],[0,50],[0,0]];
  const existingConnections = connectionMap(state.cells, state.columns);
  const column = index % state.columns;
  const row = Math.floor(index / state.columns);
  const touchingPorts = possiblePorts.filter((port) => (existingConnections.get(portKey(column, row, port)) || []).some((match) => match.index !== index));
  const suggestedId = smartTileForPorts(touchingPorts, elements.cornerStyleInput.value);
  if (!suggestedId) { showToast(`No single tile matches ${touchingPorts.length} touching ends.`, true); return; }
  const scrollLeft = elements.viewport.scrollLeft, scrollTop = elements.viewport.scrollTop;
  commit(() => { state.cells[index] = suggestedId; delete state.cellSettings[index]; });
  elements.viewport.scrollLeft = scrollLeft;
  elements.viewport.scrollTop = scrollTop;
  showToast(`Smart connector placed: ${byId[suggestedId].name}`);
}

function handleCellKeyboard(event, index, target, interactive) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (interactive) placeTile(index, selectedTileId);
    else if (gridActionMode === 'start' || gridActionMode === 'finish') setSimulationPoint(index, gridActionMode);
    return;
  }
  if (interactive && (event.key === 'Delete' || event.key === 'Backspace')) { event.preventDefault(); placeTile(index, 'empty'); return; }
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -state.columns, ArrowDown: state.columns };
  if (!(event.key in offsets)) return;
  event.preventDefault();
  const next = index + offsets[event.key];
  const crossingRow = ['ArrowLeft','ArrowRight'].includes(event.key) && Math.floor(next / state.columns) !== Math.floor(index / state.columns);
  if (next >= 0 && next < state.cells.length && !crossingRow) target.querySelector(`[data-index="${next}"]`)?.focus();
}

function resizeState(nextSettings) {
  const previousColumns = state.columns;
  const previousTileSize = state.tileSizeCm;
  const nextCells = Array(nextSettings.columns * nextSettings.rows).fill('empty');
  const nextObstacleCells = [];
  const nextCellSettings = {};
  const sharedRows = Math.min(state.rows, nextSettings.rows);
  const sharedColumns = Math.min(state.columns, nextSettings.columns);
  for (let row = 0; row < sharedRows; row += 1) for (let column = 0; column < sharedColumns; column += 1) {
    const previousIndex = row * state.columns + column;
    const nextIndex = row * nextSettings.columns + column;
    nextCells[nextIndex] = state.cells[previousIndex];
    nextObstacleCells[nextIndex] = state.obstacleCells[previousIndex] || null;
    if (state.cellSettings?.[previousIndex]) {
      const setting = state.cellSettings[previousIndex];
      nextCellSettings[nextIndex] = Number.isFinite(setting.obstacleSizeCm)
        ? { obstacleSizeCm: Math.max(1, Math.min(nextSettings.tileSizeCm, setting.obstacleSizeCm)) }
        : { curveRadiusCm: Math.max(1, Math.min(nextSettings.tileSizeCm / 2, setting.curveRadiusCm)) };
    }
  }
  const remapIndex = (index) => {
    if (index === null || index === undefined) return null;
    const column = index % previousColumns;
    const row = Math.floor(index / previousColumns);
    return column < nextSettings.columns && row < nextSettings.rows ? row * nextSettings.columns + column : null;
  };
  Object.assign(state, nextSettings, { cells: nextCells, obstacleCells: nextObstacleCells, cellSettings: nextCellSettings, startIndex: remapIndex(state.startIndex), finishIndex: remapIndex(state.finishIndex) });
  state.obstacleBoxSizeCm = Math.min(state.tileSizeCm, Math.abs(state.obstacleBoxSizeCm - previousTileSize / 2) < .01 ? state.tileSizeCm / 2 : state.obstacleBoxSizeCm);
  state.obstacleCapSizeCm = Math.min(state.tileSizeCm, Math.abs(state.obstacleCapSizeCm - previousTileSize / 3) < .01 ? state.tileSizeCm / 3 : state.obstacleCapSizeCm);
  const area = exportArea(state.columns, state.rows, state.tileSizeCm, state.tarpWidthCm, state.tarpHeightCm);
  const used = new Set();
  state.obstacles = state.obstacles.flatMap((obstacle) => {
    const point = snapCenter(obstacle.xCm, obstacle.yCm, state.obstacleStepCm, state.obstacleSizeCm, area.widthCm, area.heightCm);
    if (!point) return [];
    const key = `${point.xCm},${point.yCm}`;
    if (used.has(key)) return [];
    used.add(key);
    return [{ ...obstacle, ...point }];
  });
}

function validatedNumber(input, min, max, label) {
  const value = Number(input.value);
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(`${label} must be between ${min} and ${max}.`);
  return value;
}

function applySettings(event) {
  event.preventDefault();
  try {
    const next = {
      columns: Math.round(validatedNumber(elements.columnsInput, 1, 40, 'Columns')),
      rows: Math.round(validatedNumber(elements.rowsInput, 1, 30, 'Rows')),
      tileSizeCm: validatedNumber(elements.tileSizeInput, 5, 100, 'Tile size'),
      frameMode: 'grid',
      tarpPreset: elements.tarpPresetInput.value,
      tarpWidthCm: validatedNumber(elements.tarpWidthInput, 1, 60, 'Tarp width') * 30.48,
      tarpHeightCm: validatedNumber(elements.tarpHeightInput, 1, 60, 'Tarp height') * 30.48,
      safeMarginCm: validatedNumber(elements.safeMarginInput, 0, 50, 'Safe-edge guide'),
      exportArea: 'tarp',
      borderEnabled: elements.borderEnabledInput.checked,
      borderOffsetCm: validatedNumber(elements.borderOffsetInput, 0, 100, 'Border offset'),
      borderWidthCm: validatedNumber(elements.borderWidthInput, .1, 20, 'Border width'),
      borderColor: elements.borderColorInput.value,
      lineWidthMm: validatedNumber(elements.lineWidthInput, 5, 100, 'Line width'),
      pathWidthCm: validatedNumber(elements.pathWidthInput, 5, 300, 'White path width'),
      curveRadiusCm: Number(elements.tileSizeInput.value) / 2,
      backgroundColor: elements.backgroundColorInput.value,
      backgroundPattern: elements.backgroundPatternInput.value
    };
    const area = exportArea(next.columns, next.rows, next.tileSizeCm, next.tarpWidthCm, next.tarpHeightCm);
    if (next.borderEnabled) borderRect(area.widthCm, area.heightCm, next.borderOffsetCm, next.borderWidthCm);
    if (state.obstacles.length && !snapCenter(area.widthCm / 2, area.heightCm / 2, state.obstacleStepCm, state.obstacleSizeCm, area.widthCm, area.heightCm)) throw new Error('The obstacle footprint no longer fits this print size. Reduce its size before applying.');
    commit(() => resizeState(next), { syncInputs: true });
    showToast('Print settings applied');
  } catch (error) { showToast(error.message, true); }
}

function updateObstacleSettings() {
  try {
    const stepCm = validatedNumber(elements.obstacleStepInput, 1, 50, 'Grid spacing');
    const sizeCm = validatedNumber(elements.obstacleSizeInput, 1, 100, 'Obstacle footprint');
    const boxCm = validatedNumber(elements.obstacleBoxSizeInput, 1, state.tileSizeCm, 'Box size');
    const capCm = validatedNumber(elements.obstacleCapSizeInput, 1, state.tileSizeCm, 'End cap length');
    const area = printMargins();
    if (!snapCenter(area.exportWidthCm / 2, area.exportHeightCm / 2, stepCm, sizeCm, area.exportWidthCm, area.exportHeightCm)) throw new Error('The footprint is too large for this print area and grid spacing.');
    commit(() => {
      state.obstacleStepCm = stepCm; state.obstacleSizeCm = sizeCm;
      state.obstacleBoxSizeCm = boxCm; state.obstacleCapSizeCm = capCm; state.obstacleColor = elements.obstacleColorInput.value;
      const used = new Set();
      state.obstacles = state.obstacles.flatMap((obstacle) => {
        const point = snapCenter(obstacle.xCm, obstacle.yCm, stepCm, sizeCm, area.exportWidthCm, area.exportHeightCm);
        const key = `${point.xCm},${point.yCm}`;
        if (used.has(key)) return [];
        used.add(key);
        return [{ ...obstacle, ...point }];
      });
    });
  } catch (error) {
    elements.obstacleStepInput.value = state.obstacleStepCm;
    elements.obstacleSizeInput.value = state.obstacleSizeCm;
    elements.obstacleBoxSizeInput.value = state.obstacleBoxSizeCm;
    elements.obstacleCapSizeInput.value = state.obstacleCapSizeCm;
    showToast(error.message, true);
  }
}

function toggleObstacleMode() {
  obstacleMode = !obstacleMode;
  if (obstacleMode) panMode = false;
  renderAll();
  showToast(obstacleMode ? 'Click the print area to place the selected obstacle marking' : 'Obstacle placement finished');
}

function presetChanged() {
  const preset = elements.tarpPresetInput.value;
  if (preset === '4x8') { elements.tarpWidthInput.value = 8; elements.tarpHeightInput.value = 4; }
  if (preset === '8x4') { elements.tarpWidthInput.value = 4; elements.tarpHeightInput.value = 8; }
  const custom = preset === 'custom';
  elements.tarpWidthInput.disabled = !custom;
  elements.tarpHeightInput.disabled = !custom;
}

function addLayer(type, dataUrl = '', name = '', aspectRatio = 1.5, options = {}) {
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) aspectRatio = 1.5;
  const widthCm = type === 'text' ? 40 : type === 'arrow' ? 6 : type === 'line' ? 35 : 24;
  const heightCm = type === 'text' ? 8 : type === 'arrow' ? 6 : type === 'line' ? 0 : type === 'image' ? Math.max(1, widthCm / aspectRatio) : 16;
  const canvas = printMargins();
  const layer = {
    id: `layer-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
    type, name: name || (type === 'text' ? 'Text' : type[0].toUpperCase() + type.slice(1)), text: type === 'text' ? 'Your text' : '',
    xCm: Math.max(0, (canvas.exportWidthCm - widthCm) / 2), yCm: Math.max(0, (canvas.exportHeightCm - Math.max(heightCm, 1)) / 2),
    widthCm, heightCm, fill: type === 'arrow' ? '#df2531' : '#ffffff', noFill: false, stroke: type === 'arrow' ? '#df2531' : '#ffffff', strokeWidthCm: type === 'line' ? .5 : 0, cornerRadiusCm: 2,
    fontSizeCm: 4, fontFamily: 'Arial', fontWeight: 700, textAlign: 'start', rotation: 0, opacity: 1,
    recolor: false, tint: '#ffffff', lockAspect: true, z: 'above', visible: true, dataUrl
  };
  Object.assign(layer, options);
  if (options.widthCm) layer.xCm = Math.max(0, (canvas.exportWidthCm - layer.widthCm) / 2);
  if (options.heightCm) layer.yCm = Math.max(0, (canvas.exportHeightCm - layer.heightCm) / 2);
  if (type === 'text') fitTextLayer(layer);
  if (state.artSnapToGrid || type === 'arrow') {
    layer.xCm = snapLayerPosition(layer, 'x', layer.xCm, true);
    layer.yCm = snapLayerPosition(layer, 'y', layer.yCm, true);
  }
  selectedLayerId = layer.id;
  commit(() => { if (type === 'arrow') state.artSnapToGrid = true; state.layers.push(layer); });
  showToast(`${type === 'image' ? 'Logo / image' : type} layer added`);
}

function snapArtCm(value) {
  const step = state.artGridStepCm || 5;
  return state.artSnapToGrid ? Math.round(value / step) * step : Math.round(value * 10) / 10;
}

function snapLayerPosition(layer, axis, value, snapEnabled = state.artSnapToGrid) {
  if (!snapEnabled) return Math.round(value * 10) / 10;
  const step = state.artGridStepCm || 5;
  const size = axis === 'x' ? layer.widthCm : layer.heightCm;
  return layer.type === 'arrow' ? Math.round((value + size / 2) / step) * step - size / 2 : Math.round(value / step) * step;
}

function copySelectedLayer() {
  const layer = state.layers.find((item) => item.id === selectedLayerId);
  if (!layer) return;
  copiedLayer = { ...layer };
  pasteCount = 0;
  renderLayersPanel();
  showToast('Layer copied. Paste to duplicate it.');
}

function pasteCopiedLayer() {
  if (!copiedLayer) return;
  pasteCount += 1;
  const layer = {
    ...copiedLayer,
    id: `layer-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
    name: `${copiedLayer.name || copiedLayer.type} copy`,
    xCm: snapArtCm(copiedLayer.xCm + 5 * pasteCount),
    yCm: snapArtCm(copiedLayer.yCm + 5 * pasteCount)
  };
  selectedLayerId = layer.id;
  commit(() => state.layers.push(layer));
  showToast('Layer pasted');
}

function updateSelectedLayer(event) {
  const layer = state.layers.find((item) => item.id === selectedLayerId);
  if (!layer) return;
  try {
    const changes = {
      name: elements.layerNameInput.value.trim(), visible: elements.layerVisibleInput.checked,
      text: elements.layerTextInput.value,
      xCm: Number(elements.layerXInput.value), yCm: Number(elements.layerYInput.value),
      widthCm: Math.max(1, Number(elements.layerWidthInput.value)), heightCm: Math.max(0, Number(elements.layerHeightInput.value)),
      fill: elements.layerFillInput.value, noFill: elements.layerNoFillInput.checked, stroke: elements.layerStrokeInput.value,
      strokeWidthCm: Number(elements.layerStrokeWidthInput.value), cornerRadiusCm: Number(elements.layerCornerRadiusInput.value),
      fontSizeCm: Number(elements.layerFontSizeInput.value), fontFamily: elements.layerFontFamilyInput.value.trim() || 'Arial',
      fontWeight: Number(elements.layerFontWeightInput.value), textAlign: elements.layerTextAlignInput.value,
      lockAspect: elements.layerLockAspectInput.checked, recolor: elements.layerRecolorInput.checked, tint: elements.layerTintInput.value,
      rotation: Number(elements.layerRotationInput.value), opacity: Number(elements.layerOpacityInput.value) / 100,
      z: elements.layerZInput.value
    };
    if (![changes.xCm, changes.yCm, changes.widthCm, changes.heightCm, changes.fontSizeCm, changes.strokeWidthCm, changes.cornerRadiusCm, changes.rotation, changes.opacity].every(Number.isFinite)) throw new Error('Layer values must be numbers.');
    if (changes.fontSizeCm < .5 || changes.fontSizeCm > 50 || changes.strokeWidthCm < 0 || changes.strokeWidthCm > 10 || changes.cornerRadiusCm < 0 || changes.cornerRadiusCm > 50 || changes.rotation < -180 || changes.rotation > 180 || changes.opacity < 0 || changes.opacity > 1) throw new Error('A layer setting is outside its allowed range.');
    if (layer.type === 'image' && changes.lockAspect && layer.widthCm > 0 && layer.heightCm > 0) {
      if (event?.target === elements.layerWidthInput) changes.heightCm = Math.max(1, Math.round(layer.heightCm * changes.widthCm / layer.widthCm * 10) / 10);
      if (event?.target === elements.layerHeightInput) changes.widthCm = Math.max(1, Math.round(layer.widthCm * changes.heightCm / layer.heightCm * 10) / 10);
    }
    if (layer.type === 'text' && [elements.layerTextInput, elements.layerFontFamilyInput, elements.layerFontSizeInput, elements.layerFontWeightInput].includes(event?.target)) {
      const measured = { ...changes, widthCm: 1, heightCm: 1 };
      fitTextLayer(measured);
      changes.widthCm = measured.widthCm;
      changes.heightCm = measured.heightCm;
    }
    if (state.artSnapToGrid) {
      if (event?.target === elements.layerXInput) changes.xCm = snapLayerPosition({ ...layer, widthCm: changes.widthCm, heightCm: changes.heightCm }, 'x', changes.xCm);
      if (event?.target === elements.layerYInput) changes.yCm = snapLayerPosition({ ...layer, widthCm: changes.widthCm, heightCm: changes.heightCm }, 'y', changes.yCm);
      if (event?.target === elements.layerWidthInput) changes.widthCm = Math.max(1, snapArtCm(changes.widthCm));
      if (event?.target === elements.layerHeightInput) changes.heightCm = Math.max(1, snapArtCm(changes.heightCm));
    }
    commit(() => Object.assign(layer, changes));
  } catch (error) { showToast(error.message, true); }
}

function deleteSelectedLayer() {
  if (!selectedLayerId) return;
  const id = selectedLayerId;
  selectedLayerId = null;
  commit(() => { state.layers = state.layers.filter((layer) => layer.id !== id); });
  renderLayersPanel();
  showToast('Layer removed');
}

function moveSelectedLayer(direction) {
  const layer = state.layers.find((item) => item.id === selectedLayerId);
  if (!layer) return;
  const stack = layerStack();
  const next = stack[stack.indexOf(layer) - direction];
  if (next === undefined) return;
  reorderLayer(layer.id, next?.id || 'track', direction < 0);
}

function readFileAsDataUrl(file, callback) {
  const reader = new FileReader();
  reader.addEventListener('load', () => callback(String(reader.result)));
  reader.addEventListener('error', () => showToast('Could not read that file.', true));
  reader.readAsDataURL(file);
}

function applySimulationParameter(input, key, min, max, label) {
  try {
    const value = validatedNumber(input, min, max, label);
    commit(() => { state[key] = value; });
    const unit = key === 'robotPwm' ? ' PWM' : ['robotSizeCm', 'wheelbaseCm', 'sensorSpanCm'].includes(key) ? ' cm' : key === 'maxWheelSpeedCmS' ? ' cm/s' : '';
    setSimulationStatus('Simulation updated', `${label} set to ${value}${unit}. Plan the route again to test this setting.`);
  } catch (error) { input.value = state[key]; showToast(error.message, true); }
}

function undo() {
  if (!history.length) return;
  invalidateSimulationPlan();
  future.push(cloneState());
  state = history.pop();
  state.modified = true;
  syncSettingsInputs();
  renderAll();
}

function redo() {
  if (!future.length) return;
  invalidateSimulationPlan();
  history.push(cloneState());
  state = future.pop();
  state.modified = true;
  syncSettingsInputs();
  renderAll();
}

function syncSettingsInputs() {
  elements.columnsInput.value = state.columns; elements.rowsInput.value = state.rows; elements.tileSizeInput.value = state.tileSizeCm;
  elements.lineWidthInput.value = state.lineWidthMm; elements.pathWidthInput.value = state.pathWidthCm;
  elements.curveRadiusNote.textContent = `Curve radius is always half the tile size: ${state.tileSizeCm / 2} cm.`;
  elements.tarpPresetInput.value = state.tarpPreset; elements.tarpWidthInput.value = Number((state.tarpWidthCm / 30.48).toFixed(2)); elements.tarpHeightInput.value = Number((state.tarpHeightCm / 30.48).toFixed(2)); elements.safeMarginInput.value = state.safeMarginCm;
  elements.borderEnabledInput.checked = state.borderEnabled; elements.borderOffsetInput.value = state.borderOffsetCm; elements.borderWidthInput.value = state.borderWidthCm; elements.borderColorInput.value = state.borderColor;
  elements.backgroundColorInput.value = state.backgroundColor; elements.backgroundPatternInput.value = state.backgroundPattern;
  elements.obstacleStepInput.value = state.obstacleStepCm; elements.obstacleSizeInput.value = state.obstacleSizeCm;
  elements.obstacleBoxSizeInput.value = state.obstacleBoxSizeCm; elements.obstacleBoxSizeInput.max = state.tileSizeCm;
  elements.obstacleCapSizeInput.value = state.obstacleCapSizeCm; elements.obstacleCapSizeInput.max = state.tileSizeCm;
  elements.obstacleColorInput.value = state.obstacleColor;
  elements.robotSizeInput.value = state.robotSizeCm; elements.robotSpeedInput.value = state.robotPwm;
  elements.robotKpInput.value = state.robotKp; elements.robotKdInput.value = state.robotKd;
  elements.robotWheelSpeedInput.value = state.maxWheelSpeedCmS; elements.robotWheelbaseInput.value = state.wheelbaseCm; elements.robotSensorSpanInput.value = state.sensorSpanCm;
  elements.startHeadingInput.value = state.startHeading; elements.finishHeadingInput.value = state.finishHeading;
  presetChanged();
}

function newMap() {
  if ((state.cells.some((id) => id !== 'empty') || state.layers.length || state.obstacles.length || state.obstacleCells.some(Boolean)) && !window.confirm('Clear this map and start a new one?')) return;
  history = []; future = []; invalidateSimulationPlan();
  state = createState(DEFAULTS); selectedLayerId = null; obstacleMode = false; currentFileName = 'Untitled map';
  syncSettingsInputs(); renderAll(); showToast('New 4 × 8 ft map ready');
}

function serializeProject() { return JSON.stringify({ ...state, modified: undefined }, null, 2); }

function isValidProject(project) {
  return project && [1,2,3,4].includes(project.version) && Number.isInteger(project.columns) && Number.isInteger(project.rows)
    && project.columns >= 1 && project.columns <= 40 && project.rows >= 1 && project.rows <= 30
    && Number.isFinite(project.tileSizeCm) && Number.isFinite(project.lineWidthMm)
    && Array.isArray(project.cells) && project.cells.length === project.columns * project.rows
    && project.cells.every((id) => Boolean(byId[id]) && !byId[id].tool);
}

function normalizeProject(project) {
  const trackWidth = project.columns * project.tileSizeCm;
  const trackHeight = project.rows * project.tileSizeCm;
  const surfaceWidth = Number.isFinite(project.tarpWidthCm) ? project.tarpWidthCm : trackWidth;
  const surfaceHeight = Number.isFinite(project.tarpHeightCm) ? project.tarpHeightCm : trackHeight;
  const borderOffsetCm = Number.isFinite(project.borderOffsetCm) ? Math.max(0, Math.min(100, project.borderOffsetCm)) : 3;
  const borderWidthCm = Number.isFinite(project.borderWidthCm) ? Math.max(.1, Math.min(20, project.borderWidthCm)) : .5;
  const minimumPrintSide = Math.min(surfaceWidth, surfaceHeight);
  const fits4x8 = trackWidth <= 243.84 && trackHeight <= 121.92;
  const oldFrame = project.frameMode !== 'grid'
    ? occupiedFrame(project.cells, project.columns, project.rows, project.tileSizeCm, 'compact')
    : { minX: 0, minY: 0 };
  const obstacleStepCm = Number.isFinite(project.obstacleStepCm) && project.obstacleStepCm >= 1 && project.obstacleStepCm <= 50 ? project.obstacleStepCm : 5;
  const obstacleSizeCm = Number.isFinite(project.obstacleSizeCm) && project.obstacleSizeCm >= 1 && project.obstacleSizeCm <= 100 ? project.obstacleSizeCm : 15;
  return {
    ...createState({ ...DEFAULTS, columns: project.columns, rows: project.rows }),
    ...project,
    version: 4,
    obstacleStepCm, obstacleSizeCm,
    obstacles: Array.isArray(project.obstacles) ? project.obstacles.flatMap((obstacle) => {
      const point = snapCenter(obstacle?.xCm, obstacle?.yCm, obstacleStepCm, obstacleSizeCm, surfaceWidth, surfaceHeight);
      return point ? [{ id: typeof obstacle.id === 'string' ? obstacle.id : crypto.randomUUID(), ...point }] : [];
    }) : [],
    obstacleCells: Array.isArray(project.obstacleCells) ? Array.from({ length: project.cells.length }, (_, index) => ['box', 'cap-h', 'cap-v'].includes(project.obstacleCells[index]) ? project.obstacleCells[index] : null) : [],
    obstacleBoxSizeCm: Number.isFinite(project.obstacleBoxSizeCm) ? Math.max(1, Math.min(project.tileSizeCm, project.obstacleBoxSizeCm)) : project.tileSizeCm / 2,
    obstacleCapSizeCm: Number.isFinite(project.obstacleCapSizeCm) ? Math.max(1, Math.min(project.tileSizeCm, project.obstacleCapSizeCm)) : project.tileSizeCm / 3,
    obstacleColor: /^#[\da-f]{6}$/i.test(project.obstacleColor) ? project.obstacleColor : '#ffcf5e',
    tarpPreset: project.tarpPreset || (fits4x8 ? '4x8' : 'custom'),
    tarpWidthCm: Number.isFinite(project.tarpWidthCm) ? project.tarpWidthCm : fits4x8 ? 243.84 : trackWidth,
    tarpHeightCm: Number.isFinite(project.tarpHeightCm) ? project.tarpHeightCm : fits4x8 ? 121.92 : trackHeight,
    safeMarginCm: Number.isFinite(project.safeMarginCm) ? project.safeMarginCm : 3,
    exportArea: 'tarp',
    borderEnabled: project.borderEnabled === true && 2 * (borderOffsetCm + borderWidthCm) < minimumPrintSide,
    borderOffsetCm,
    borderWidthCm,
    borderColor: /^#[\da-f]{6}$/i.test(project.borderColor) ? project.borderColor : '#ffffff',
    backgroundColor: project.backgroundColor || '#050608', backgroundPattern: project.backgroundPattern || 'none', backgroundImage: project.backgroundImage || '',
    backgroundImageOpacity: Number.isFinite(project.backgroundImageOpacity) ? Math.max(0, Math.min(1, project.backgroundImageOpacity)) : 1,
    backgroundOverlayColor: project.backgroundOverlayColor || '#000000',
    backgroundOverlayOpacity: Number.isFinite(project.backgroundOverlayOpacity) ? Math.max(0, Math.min(1, project.backgroundOverlayOpacity)) : 0,
    artSnapToGrid: project.artSnapToGrid === true,
    artGridStepCm: [1, 2, 5, 10, 15, 20].includes(project.artGridStepCm) ? project.artGridStepCm : 5,
    layers: Array.isArray(project.layers) ? project.layers.map((layer) => {
      const normalized = { ...layer, xCm: (Number(layer.xCm) || 0) + oldFrame.minX, yCm: (Number(layer.yCm) || 0) + oldFrame.minY };
      if (normalized.fontFamily === 'UniSansHeavyCAPS') normalized.fontFamily = 'Uni Sans Heavy CAPS';
      if (normalized.type === 'text') fitTextLayer(normalized);
      return normalized;
    }) : [],
    robotSizeCm: Number.isFinite(project.robotSizeCm) ? project.robotSizeCm : 20,
    robotPwm: Number.isFinite(project.robotPwm) ? Math.max(0, Math.min(255, project.robotPwm)) : 120,
    robotKp: Number.isFinite(project.robotKp) ? Math.max(0, Math.min(2, project.robotKp)) : .07,
    robotKd: Number.isFinite(project.robotKd) ? Math.max(0, Math.min(2, project.robotKd)) : .08,
    maxWheelSpeedCmS: Number.isFinite(project.maxWheelSpeedCmS) ? Math.max(5, Math.min(200, project.maxWheelSpeedCmS)) : 60,
    wheelbaseCm: Number.isFinite(project.wheelbaseCm) ? Math.max(5, Math.min(50, project.wheelbaseCm)) : 16,
    sensorSpanCm: Number.isFinite(project.sensorSpanCm) ? Math.max(2, Math.min(30, project.sensorSpanCm)) : 12,
    pathWidthCm: Number.isFinite(project.pathWidthCm) ? project.pathWidthCm : 25,
    curveRadiusCm: project.tileSizeCm / 2,
    frameMode: 'grid',
    cellSettings: project.cellSettings && typeof project.cellSettings === 'object'
      ? Object.fromEntries(Object.entries(project.cellSettings).flatMap(([key, value]) => {
        const index = Number(key);
        if (!Number.isInteger(index) || index < 0 || index >= project.cells.length) return [];
        if (isObstaclePathTile(byId[project.cells[index]]) && Number.isFinite(value?.obstacleSizeCm)) return [[key, { obstacleSizeCm: Math.max(1, Math.min(project.tileSizeCm, value.obstacleSizeCm)) }]];
        if (Number.isFinite(value?.curveRadiusCm)) return [[key, { curveRadiusCm: Math.max(1, Math.min(project.tileSizeCm / 2, value.curveRadiusCm)) }]];
        return [];
      })) : {},
    shortcuts: { ...DEFAULTS.shortcuts, ...(project.shortcuts || {}) },
    watermark: { ...DEFAULTS.watermark, ...(project.watermark || {}) },
    startHeading: project.startHeading || 'E', finishHeading: project.finishHeading || 'E',
    startIndex: Number.isInteger(project.startIndex) && project.startIndex >= 0 && project.startIndex < project.cells.length ? project.startIndex : null,
    finishIndex: Number.isInteger(project.finishIndex) && project.finishIndex >= 0 && project.finishIndex < project.cells.length ? project.finishIndex : null,
    cells: [...project.cells], modified: false
  };
}

async function saveProject() {
  try {
    const result = await window.lineTraceFiles.saveProject(serializeProject());
    if (result.canceled) return;
    currentFileName = result.path.split(/[\\/]/).pop(); state.modified = false; renderMetrics(openPorts(state.cells, state.columns).length); showToast('Project saved');
  } catch (error) { showToast(`Could not save: ${error.message}`, true); }
}

async function openProject() {
  try {
    const result = await window.lineTraceFiles.loadProject();
    if (result.canceled) return;
    const project = JSON.parse(result.data);
    if (!isValidProject(project)) throw new Error('This is not a valid Line Trace Grid project.');
    invalidateSimulationPlan(); history = []; future = []; state = normalizeProject(project); selectedLayerId = null; obstacleMode = false;
    currentFileName = result.path.split(/[\\/]/).pop(); syncSettingsInputs(); renderAll(); showToast('Project opened');
  } catch (error) { showToast(`Could not open: ${error.message}`, true); }
}

function escapeXml(value) { return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function patternMarkup(widthMm, heightMm) {
  if (state.backgroundPattern === 'none') return '';
  const color = 'rgba(255,255,255,.14)';
  if (state.backgroundPattern === 'dots') return `<pattern id="bg-pattern" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="${color}" /></pattern><rect width="${widthMm}" height="${heightMm}" fill="url(#bg-pattern)" />`;
  if (state.backgroundPattern === 'grid') return `<pattern id="bg-pattern" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="${color}" stroke-width="1" /></pattern><rect width="${widthMm}" height="${heightMm}" fill="url(#bg-pattern)" />`;
  return `<pattern id="bg-pattern" width="52" height="52" patternUnits="userSpaceOnUse"><path d="M0 26H20V0M52 26H32V52" fill="none" stroke="#28c7a0" stroke-opacity=".18" stroke-width="2" /></pattern><rect width="${widthMm}" height="${heightMm}" fill="url(#bg-pattern)" />`;
}

function layerMarkup(layer) {
  const x = layer.xCm * 10, y = layer.yCm * 10, width = layer.widthCm * 10, height = layer.heightCm * 10;
  let content;
  if (layer.type === 'text') {
    const size = (layer.fontSizeCm || 4) * 10;
    const anchor = layer.textAlign || 'start';
    const textX = x + (anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0);
    const lines = String(layer.text || '').split('\n');
    const face = printFontForLayer(layer);
    if (face) content = lines.map((line, index) => {
      const lineX = textX - (anchor === 'middle' ? face.getAdvanceWidth(line, size) / 2 : anchor === 'end' ? face.getAdvanceWidth(line, size) : 0);
      return `<path d="${face.getPath(line, lineX, y + size + index * size * 1.2, size).toPathData(2)}" fill="${escapeXml(layer.fill)}" />`;
    }).join('');
    else {
      const spans = lines.map((line, index) => `<tspan x="${textX}" dy="${index ? size * 1.2 : 0}">${escapeXml(line)}</tspan>`).join('');
      content = `<text x="${textX}" y="${y + size}" fill="${layer.fill}" font-family="${escapeXml(layer.fontFamily === 'UniSansHeavyCAPS' ? 'Uni Sans Heavy CAPS' : layer.fontFamily || 'Arial')}" font-size="${size}" font-weight="${layer.fontWeight || 700}" text-anchor="${anchor}">${spans}</text>`;
    }
  } else if (layer.type === 'rect') content = `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${(layer.cornerRadiusCm ?? 2) * 10}" fill="${layer.noFill ? 'none' : layer.fill}" stroke="${layer.stroke}" stroke-width="${(layer.strokeWidthCm ?? .2) * 10}" />`;
  else if (layer.type === 'circle') content = `<ellipse cx="${x + width/2}" cy="${y + height/2}" rx="${width/2}" ry="${height/2}" fill="${layer.noFill ? 'none' : layer.fill}" stroke="${layer.stroke}" stroke-width="${(layer.strokeWidthCm ?? .2) * 10}" />`;
  else if (layer.type === 'line') content = `<line x1="${x}" y1="${y}" x2="${x + width}" y2="${y + height}" stroke="${layer.stroke}" stroke-width="${(layer.strokeWidthCm ?? .5) * 10}" stroke-linecap="round" />`;
  else if (layer.type === 'arrow') content = `<polygon points="${x},${y} ${x + width},${y + height / 2} ${x},${y + height}" fill="${escapeXml(layer.fill)}" stroke="${escapeXml(layer.stroke)}" stroke-width="${(layer.strokeWidthCm ?? 0) * 10}" />`;
  else {
    const id = `tint-${String(layer.id).replace(/[^A-Za-z0-9_-]/g, '')}`;
    const tint = layer.recolor ? `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feFlood flood-color="${layer.tint || '#ffffff'}" result="paint"/><feComposite in="paint" in2="SourceAlpha" operator="in"/></filter>` : '';
    content = `${tint}<image x="${x}" y="${y}" width="${width}" height="${height}" href="${escapeXml(layer.dataUrl)}" preserveAspectRatio="xMidYMid meet"${layer.recolor ? ` filter="url(#${id})"` : ''} />`;
  }
  return `<g opacity="${layer.opacity ?? 1}" transform="rotate(${layer.rotation || 0} ${x + width / 2} ${y + height / 2})">${content}</g>`;
}

function buildSvg(pixelWidth = null, { trackOnly = false, obstacleGuide = false } = {}) {
  const tileMm = state.tileSizeCm * 10;
  const margins = printMargins();
  const widthMm = margins.exportWidthCm * 10;
  const heightMm = margins.exportHeightCm * 10;
  const offsetX = margins.exportOffsetXCm * 10;
  const offsetY = margins.exportOffsetYCm * 10;
  // Paths use 0–100 tile units; the tile transform scales their strokes into millimetres.
  const tileScale = tileMm / 100;
  const pathEntries = state.cells.map((tileId, index) => {
    const tile = byId[tileId];
    if (!tile?.path || tile.id.startsWith('obstacle-')) return null;
    const column = index % state.columns;
    const row = Math.floor(index / state.columns);
    const markup = (path) => `<path d="${path}" transform="translate(${offsetX + column * tileMm} ${offsetY + row * tileMm}) scale(${tileScale})" />`;
    const full = markup(pathForTile(tile, curveRatioForCell(index)));
    const split = splitTracePaths(tile);
    return { bed: full, solid: split ? markup(split.solid) : tile.dashed ? '' : full, broken: split ? markup(split.broken) : tile.dashed ? full : '' };
  }).filter(Boolean);
  const paths = pathEntries.map((entry) => entry.bed).join('\n');
  const solidPaths = pathEntries.map((entry) => entry.solid).join('\n');
  const brokenPaths = pathEntries.map((entry) => entry.broken).join('\n');
  const obstacleTrackPaths = trackShapes(state.cells.map((id) => id.startsWith('obstacle-') && !['obstacle-box', 'obstacle-cap-h', 'obstacle-cap-v'].includes(id) ? id.slice('obstacle-'.length) : null), state.columns, state.tileSizeCm, state.obstacleBoxSizeCm, state.obstacleCapSizeCm, (index) => state.cellSettings[index]?.obstacleSizeCm)
    .concat(obstacleShapes(state.cells.map((id) => id === 'obstacle-box' ? 'box' : id === 'obstacle-cap-h' ? 'cap-h' : id === 'obstacle-cap-v' ? 'cap-v' : null), state.columns, state.tileSizeCm, state.obstacleBoxSizeCm, state.obstacleCapSizeCm)).map((shape) => {
    const toX = (value) => offsetX + Number(value) * 10, toY = (value) => offsetY + Number(value) * 10;
    const lines = shape.paths.map((path) => {
      const match = path.match(/^M ([\d.]+) ([\d.]+) ([HV]) ([\d.]+)$/);
      if (!match) return '';
      const x = toX(match[1]), y = toY(match[2]);
      return `M ${x} ${y} L ${match[3] === 'H' ? toX(match[4]) : x} ${match[3] === 'V' ? toY(match[4]) : y}`;
    }).join(' ');
    const box = shape.kind === 'box' ? ` M ${toX(shape.x)} ${toY(shape.y)} L ${toX(shape.x + shape.width)} ${toY(shape.y)} L ${toX(shape.x + shape.width)} ${toY(shape.y + shape.height)} L ${toX(shape.x)} ${toY(shape.y + shape.height)} Z` : '';
    return `<path d="${lines}${box}" />`;
  }).join('');
  const below = trackOnly ? '' : state.layers.filter((layer) => layer.visible !== false && layer.z !== 'above').map(layerMarkup).join('\n');
  const above = trackOnly ? '' : state.layers.filter((layer) => layer.visible !== false && layer.z === 'above').map(layerMarkup).join('\n');
  const obstacleTileMarkup = obstacleShapes(state.obstacleCells, state.columns, state.tileSizeCm, state.obstacleBoxSizeCm, state.obstacleCapSizeCm).map((shape) => {
    const lines = shape.paths.map((path) => {
      const match = path.match(/^M ([\d.]+) ([\d.]+) ([HV]) ([\d.]+)$/);
      if (!match) return '';
      const x = offsetX + Number(match[1]) * 10, y = offsetY + Number(match[2]) * 10;
      const end = Number(match[4]) * 10;
      return `<line x1="${x}" y1="${y}" x2="${match[3] === 'H' ? offsetX + end : x}" y2="${match[3] === 'V' ? offsetY + end : y}" />`;
    }).join('');
    const box = shape.kind === 'box' ? `<rect x="${offsetX + shape.x * 10}" y="${offsetY + shape.y * 10}" width="${shape.width * 10}" height="${shape.height * 10}" fill="${escapeXml(state.backgroundColor)}" />` : '';
    return `<g fill="none" stroke="${escapeXml(state.obstacleColor)}" stroke-width="${state.lineWidthMm}" stroke-linecap="round" stroke-linejoin="round">${lines}${box}</g>`;
  }).join('');
  const dimensions = pixelWidth === null ? `width="${widthMm}mm" height="${heightMm}mm"` : `width="${pixelWidth}px" height="${Math.round(pixelWidth * heightMm / widthMm)}px"`;
  const border = state.borderEnabled ? borderRect(margins.exportWidthCm, margins.exportHeightCm, state.borderOffsetCm, state.borderWidthCm) : null;
  const borderMarkup = border ? `<rect x="${border.xCm * 10}" y="${border.yCm * 10}" width="${border.widthCm * 10}" height="${border.heightCm * 10}" fill="none" stroke="${escapeXml(state.borderColor)}" stroke-width="${state.borderWidthCm * 10}" />` : '';
  const obstacleGrid = obstacleGuide ? `<defs><pattern id="obstacle-placement-grid" width="${state.obstacleStepCm * 10}" height="${state.obstacleStepCm * 10}" patternUnits="userSpaceOnUse"><path d="M0 0H${state.obstacleStepCm * 10}M0 0V${state.obstacleStepCm * 10}" fill="none" stroke="#ffd36b" stroke-opacity=".42" stroke-width="1" /></pattern></defs><rect width="${widthMm}" height="${heightMm}" fill="url(#obstacle-placement-grid)" />` : '';
  const obstacleMarkers = obstacleGuide ? state.obstacles.map((obstacle, index) => {
    const x = obstacle.xCm * 10, y = obstacle.yCm * 10, size = state.obstacleSizeCm * 10;
    return `<g><title>O${index + 1}: ${obstacle.xCm} cm from left, ${obstacle.yCm} cm from top</title><rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" fill="#e43746" fill-opacity=".66" stroke="#ffffff" stroke-width="3" stroke-dasharray="8 5" /><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="#ffffff" stroke="#541015" stroke-width="2" paint-order="stroke" font-family="Arial, sans-serif" font-weight="700" font-size="${Math.min(45, size * .38)}">O${index + 1}</text></g>`;
  }).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" ${dimensions} viewBox="0 0 ${widthMm} ${heightMm}">
  <defs><clipPath id="print-area-clip"><rect x="0" y="0" width="${widthMm}" height="${heightMm}" /></clipPath></defs>
  <g clip-path="url(#print-area-clip)">
  <rect width="100%" height="100%" fill="${state.backgroundColor}" />
  ${state.backgroundImage ? `<image width="100%" height="100%" href="${escapeXml(state.backgroundImage)}" opacity="${state.backgroundImageOpacity ?? 1}" preserveAspectRatio="xMidYMid slice" />${state.backgroundOverlayOpacity > 0 ? `<rect width="100%" height="100%" fill="${escapeXml(state.backgroundOverlayColor || '#000000')}" opacity="${state.backgroundOverlayOpacity}" />` : ''}` : patternMarkup(widthMm, heightMm)}
  <g id="artwork-below">${below}</g>
  <g fill="none" stroke="white" stroke-width="${state.pathWidthCm * 10 / tileScale}" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
  <g class="obstacle-track-bed" fill="none" stroke="white" stroke-width="${state.pathWidthCm * 10}" stroke-linecap="round" stroke-linejoin="round">${obstacleTrackPaths}</g>
  <g fill="none" stroke="black" stroke-width="${state.lineWidthMm / tileScale}" stroke-linecap="round" stroke-linejoin="round">${solidPaths}</g>
  <g class="broken-track-line" fill="none" stroke="black" stroke-width="${state.lineWidthMm / tileScale}" stroke-dasharray="30 20" stroke-dashoffset="15" stroke-linecap="butt">${brokenPaths}</g>
  <g class="obstacle-track-line" fill="none" stroke="black" stroke-width="${state.lineWidthMm}" stroke-linecap="round" stroke-linejoin="round">${obstacleTrackPaths}</g>
  ${obstacleTileMarkup}
  ${obstacleGrid}${obstacleMarkers}
  ${borderMarkup}
  <g id="artwork-above">${above}</g>
  </g>
</svg>\n`;
}

async function exportObstacleGuide() {
  if (!state.obstacles.length) { showToast('Mark at least one possible obstacle location first.', true); return; }
  try {
    const result = await window.lineTraceFiles.exportSvg({ svg: buildSvg(null, { trackOnly: true, obstacleGuide: true }), filename: 'line-trace-obstacle-guide.svg' });
    if (!result.canceled) showToast('Organizer obstacle guide exported at print size');
  } catch (error) { showToast(`Could not export guide: ${error.message}`, true); }
}

async function exportSvg() {
  if (!state.cells.some((id) => id !== 'empty') && !state.layers.some((layer) => layer.visible !== false)) { showToast('Place a path or visible artwork before exporting.', true); return; }
  try {
    await printFontsReady;
    const result = await window.lineTraceFiles.exportSvg(buildSvg());
    if (!result.canceled) showToast('Print-sized SVG exported');
  } catch (error) { showToast(`Could not export: ${error.message}`, true); }
}

async function exportTrackSvg() {
  if (!state.cells.some((id) => id !== 'empty')) { showToast('Place a path tile before exporting the track.', true); return; }
  try {
    const result = await window.lineTraceFiles.exportSvg({ svg: buildSvg(), filename: 'line-trace-track.svg' });
    if (!result.canceled) showToast('Track-only SVG exported at print size');
  } catch (error) { showToast(`Could not export track: ${error.message}`, true); }
}

async function exportPrintPdf() {
  if (!state.cells.some((id) => id !== 'empty')) { showToast('Place a path tile before exporting the track.', true); return; }
  try {
    const result = await window.lineTraceFiles.exportPdf(buildSvg());
    if (!result.canceled) showToast('Print-size PDF exported for Photoshop');
  } catch (error) { showToast(`Could not export PDF: ${error.message}`, true); }
}

async function exportCanvaSvg() {
  if (!state.cells.some((id) => id !== 'empty')) { showToast('Place a path tile before exporting the track.', true); return; }
  try {
    const result = await window.lineTraceFiles.exportSvg({ svg: buildSvg(200), filename: 'line-trace-canva.svg' });
    if (!result.canceled) showToast('Canva upload SVG exported; use the canvas size shown here');
  } catch (error) { showToast(`Could not export: ${error.message}`, true); }
}

function pngDimensions(widthPx = Number(elements.pngWidthInput.value)) {
  const margins = printMargins();
  return { width: widthPx, height: Math.round(widthPx * margins.exportHeightCm / margins.exportWidthCm) };
}

function updatePngSizeNote() {
  const { width, height } = pngDimensions();
  const dpi = width / (printMargins().exportWidthCm / 2.54);
  elements.pngSizeNote.textContent = Number.isFinite(height) && height > 0 ? `${width.toLocaleString()} × ${height.toLocaleString()} px · about ${dpi.toFixed(0)} DPI at print size` : 'Enter an output width.';
}

async function renderPngBlob(widthPx) {
  await printFontsReady;
  const { width, height } = pngDimensions(widthPx);
  if (!Number.isInteger(width) || width < 1000 || width > 16000 || height < 1 || height > 16000 || width * height > 100_000_000) throw new Error('PNG is too large for one image. Reduce the pixel width or export SVG for full-scale vector printing.');
  const url = URL.createObjectURL(new Blob([buildSvg(width)], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create the PNG canvas.');
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error('Could not encode the PNG. Try a smaller width or export SVG.');
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

async function exportPng() {
  if (!state.cells.some((id) => id !== 'empty') && !state.layers.some((layer) => layer.visible !== false)) { showToast('Place a path or visible artwork before exporting.', true); return; }
  elements.artExportPngButton.disabled = true;
  showToast('Rendering print PNG…');
  try {
    const blob = await renderPngBlob(Number(elements.pngWidthInput.value));
    const result = await window.lineTraceFiles.exportPng(new Uint8Array(await blob.arrayBuffer()));
    if (!result.canceled) showToast('Print PNG exported');
  } catch (error) { showToast(`Could not export PNG: ${error.message}`, true); }
  finally { elements.artExportPngButton.disabled = false; }
}

function showToast(message, isError = false) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.className = `toast visible${isError ? ' error' : ''}`;
  toastTimer = setTimeout(() => { elements.toast.className = 'toast'; }, 2600);
}

function setZoom(nextZoom, clientX, clientY) {
  const viewport = elements.viewport;
  const before = elements.mapGrid.getBoundingClientRect();
  const area = viewport.getBoundingClientRect();
  const anchorX = clientX ?? area.left + area.width / 2;
  const anchorY = clientY ?? area.top + area.height / 2;
  const fractionX = before.width ? (anchorX - before.left) / before.width : .5;
  const fractionY = before.height ? (anchorY - before.top) / before.height : .5;
  viewZoom = Math.max(.5, Math.min(3, nextZoom));
  renderAll();
  const after = elements.mapGrid.getBoundingClientRect();
  viewport.scrollLeft += after.left + fractionX * after.width - anchorX;
  viewport.scrollTop += after.top + fractionY * after.height - anchorY;
}

function centerMap() {
  elements.viewport.scrollLeft = (elements.viewport.scrollWidth - elements.viewport.clientWidth) / 2;
  elements.viewport.scrollTop = (elements.viewport.scrollHeight - elements.viewport.clientHeight) / 2;
}

function setTestZoom(nextZoom, clientX, clientY) {
  const viewport = elements.testViewport;
  const before = elements.testGrid.getBoundingClientRect();
  const area = viewport.getBoundingClientRect();
  const anchorX = clientX ?? area.left + area.width / 2;
  const anchorY = clientY ?? area.top + area.height / 2;
  const fractionX = before.width ? (anchorX - before.left) / before.width : .5;
  const fractionY = before.height ? (anchorY - before.top) / before.height : .5;
  testZoom = Math.max(.5, Math.min(4, nextZoom));
  renderGrid(elements.testGrid, viewport, { simulationView: true });
  elements.testZoomLabelButton.textContent = testZoom === 1 ? 'Fit' : `${Math.round(testZoom * 100)}%`;
  const after = elements.testGrid.getBoundingClientRect();
  viewport.scrollLeft += after.left + fractionX * after.width - anchorX;
  viewport.scrollTop += after.top + fractionY * after.height - anchorY;
}

function centerTestMap() {
  elements.testViewport.scrollLeft = (elements.testViewport.scrollWidth - elements.testViewport.clientWidth) / 2;
  elements.testViewport.scrollTop = (elements.testViewport.scrollHeight - elements.testViewport.clientHeight) / 2;
}

function setArtZoom(nextZoom, clientX, clientY) {
  const viewport = elements.artViewport;
  const before = elements.artGrid.getBoundingClientRect();
  const area = viewport.getBoundingClientRect();
  const anchorX = clientX ?? area.left + area.width / 2;
  const anchorY = clientY ?? area.top + area.height / 2;
  const fractionX = before.width ? (anchorX - before.left) / before.width : .5;
  const fractionY = before.height ? (anchorY - before.top) / before.height : .5;
  artZoom = Math.max(.25, Math.min(8, nextZoom));
  renderArtPreview();
  const after = elements.artGrid.getBoundingClientRect();
  viewport.scrollLeft += after.left + fractionX * after.width - anchorX;
  viewport.scrollTop += after.top + fractionY * after.height - anchorY;
}

function centerArt() {
  elements.artViewport.scrollLeft = (elements.artViewport.scrollWidth - elements.artViewport.clientWidth) / 2;
  elements.artViewport.scrollTop = (elements.artViewport.scrollHeight - elements.artViewport.clientHeight) / 2;
}

function togglePan() {
  panMode = !panMode;
  if (panMode) obstacleMode = false;
  renderAll();
  showToast(panMode ? 'Hand pan enabled — drag the canvas' : 'Track placement enabled');
}

function beginViewportPan(event, viewport) {
  if (!panMode || event.button !== 0) return;
  event.preventDefault();
  panDrag = { viewport, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
  viewport.setPointerCapture?.(event.pointerId);
}

function moveViewportPan(event) {
  if (!panDrag) return;
  panDrag.viewport.scrollLeft = panDrag.left - (event.clientX - panDrag.x);
  panDrag.viewport.scrollTop = panDrag.top - (event.clientY - panDrag.y);
}

function endViewportPan() { panDrag = null; }

elements.settingsForm.addEventListener('submit', applySettings);
elements.obstacleStepInput.addEventListener('change', updateObstacleSettings);
elements.obstacleSizeInput.addEventListener('change', updateObstacleSettings);
elements.obstacleBoxSizeInput.addEventListener('change', updateObstacleSettings);
elements.obstacleCapSizeInput.addEventListener('change', updateObstacleSettings);
elements.obstacleColorInput.addEventListener('change', updateObstacleSettings);
elements.obstacleToolInput.addEventListener('change', () => { obstacleMode = true; panMode = false; renderAll(); });
document.querySelectorAll('[data-obstacle-tool]').forEach((button) => button.addEventListener('click', () => {
  const tool = button.dataset.obstacleTool;
  obstacleMode = tool !== 'track';
  if (obstacleMode) { elements.obstacleToolInput.value = tool; panMode = false; }
  renderAll();
}));
elements.obstacleModeButton.addEventListener('click', toggleObstacleMode);
elements.obstacleExportButton.addEventListener('click', exportObstacleGuide);
elements.obstacleClearButton.addEventListener('click', () => { if (state.obstacles.length) commit(() => { state.obstacles = []; }); });
elements.tileEditorForm.addEventListener('submit', applyTileEditor);
elements.tileCurveInput.addEventListener('input', updateTileEditorPreview);
elements.tileEditorClose.addEventListener('click', closeTileEditor);
elements.tileEditorCancel.addEventListener('click', closeTileEditor);
elements.tileEditorRemove.addEventListener('click', removeEditedTile);
elements.tileEditorDialog.addEventListener('close', () => { editingCellIndex = null; });
elements.tarpPresetInput.addEventListener('change', presetChanged);
elements.settingsForm.addEventListener('input', renderSetupPreview);
elements.settingsForm.addEventListener('change', renderSetupPreview);
elements.tileSizeInput.addEventListener('input', () => {
  const tileSize = Math.max(1, Number(elements.tileSizeInput.value) || state.tileSizeCm);
  elements.curveRadiusNote.textContent = `Curve radius is always half the tile size: ${tileSize / 2} cm.`;
});
elements.pathWidthInput.addEventListener('input', updateRobotFitNote);
elements.tileSearch.addEventListener('input', renderPalette);
elements.tileGroup.addEventListener('change', renderPalette);
elements.paletteBasicButton.addEventListener('click', () => setPaletteMode('basic'));
elements.paletteAdvancedButton.addEventListener('click', () => setPaletteMode('advanced'));
elements.mapTab.addEventListener('click', () => setActivePage('map'));
elements.artTab.addEventListener('click', () => setActivePage('art'));
elements.labTab.addEventListener('click', () => setActivePage('lab'));
elements.zoomOutButton.addEventListener('click', () => setZoom(viewZoom / 1.25));
elements.zoomInButton.addEventListener('click', () => setZoom(viewZoom * 1.25));
elements.zoomLabelButton.addEventListener('click', () => { setZoom(1); centerMap(); });
elements.centerButton.addEventListener('click', centerMap);
elements.viewport.addEventListener('wheel', (event) => { if (!event.altKey || event.ctrlKey) return; event.preventDefault(); setZoom(viewZoom * (event.deltaY < 0 ? 1.12 : 1 / 1.12), event.clientX, event.clientY); }, { passive: false });
elements.testZoomOutButton.addEventListener('click', () => setTestZoom(testZoom / 1.25));
elements.testZoomInButton.addEventListener('click', () => setTestZoom(testZoom * 1.25));
elements.testZoomLabelButton.addEventListener('click', () => { setTestZoom(1); centerTestMap(); });
elements.testCenterButton.addEventListener('click', centerTestMap);
elements.testViewport.addEventListener('wheel', (event) => { if (!event.altKey || event.ctrlKey) return; event.preventDefault(); setTestZoom(testZoom * (event.deltaY < 0 ? 1.12 : 1 / 1.12), event.clientX, event.clientY); }, { passive: false });
elements.artZoomOutButton.addEventListener('click', () => setArtZoom(artZoom / 1.25));
elements.artZoomInButton.addEventListener('click', () => setArtZoom(artZoom * 1.25));
elements.artZoomLabelButton.addEventListener('click', () => { setArtZoom(1); centerArt(); });
elements.artCenterButton.addEventListener('click', centerArt);
elements.artPreviewButton.addEventListener('click', () => setArtPreviewMode(!artPreviewMode));
elements.artSnapGridInput.addEventListener('change', () => commit(() => {
  state.artSnapToGrid = elements.artSnapGridInput.checked;
  if (state.artSnapToGrid) state.layers.filter((layer) => layer.type === 'arrow').forEach((layer) => {
    layer.xCm = snapLayerPosition(layer, 'x', layer.xCm);
    layer.yCm = snapLayerPosition(layer, 'y', layer.yCm);
  });
}));
elements.artGridStepInput.addEventListener('change', () => commit(() => {
  state.artGridStepCm = Number(elements.artGridStepInput.value);
  if (state.artSnapToGrid) state.layers.filter((layer) => layer.type === 'arrow').forEach((layer) => {
    layer.xCm = snapLayerPosition(layer, 'x', layer.xCm);
    layer.yCm = snapLayerPosition(layer, 'y', layer.yCm);
  });
}));
elements.artViewport.addEventListener('wheel', (event) => { event.preventDefault(); setArtZoom(artZoom * (event.deltaY < 0 ? 1.12 : 1 / 1.12), event.clientX, event.clientY); }, { passive: false });
elements.panButton.addEventListener('click', togglePan);
elements.toggleConfigButton.addEventListener('click', () => {
  const hidden = elements.makerWorkspace.classList.toggle('settings-hidden');
  elements.toggleConfigButton.textContent = hidden ? 'Show setup' : 'Hide setup';
  requestAnimationFrame(renderAll);
});
[elements.viewport, elements.testViewport].forEach((viewport) => {
  viewport.addEventListener('pointerdown', (event) => beginViewportPan(event, viewport));
  viewport.addEventListener('pointermove', moveViewportPan);
  viewport.addEventListener('pointerup', endViewportPan);
  viewport.addEventListener('pointercancel', endViewportPan);
});
elements.undoButton.addEventListener('click', undo); elements.redoButton.addEventListener('click', redo);
elements.newButton.addEventListener('click', newMap); elements.openButton.addEventListener('click', openProject); elements.saveButton.addEventListener('click', saveProject); elements.exportButton.addEventListener('click', () => setActivePage('art'));
elements.artExportSvgButton.addEventListener('click', exportSvg);
elements.artExportTrackSvgButton.addEventListener('click', exportTrackSvg);
elements.artExportPdfButton.addEventListener('click', exportPrintPdf);
elements.artExportCanvaSvgButton.addEventListener('click', exportCanvaSvg);
elements.artExportPngButton.addEventListener('click', exportPng);
elements.pngWidthInput.addEventListener('input', updatePngSizeNote);
elements.backgroundImageButton.addEventListener('click', () => elements.backgroundImageInput.click());
elements.artBackgroundImageButton.addEventListener('click', () => elements.backgroundImageInput.click());
const clearBackgroundImage = () => { if (!state.backgroundImage) return; commit(() => { state.backgroundImage = ''; }); showToast('Color background active'); };
elements.clearBackgroundImageButton.addEventListener('click', clearBackgroundImage);
elements.artClearBackgroundButton.addEventListener('click', clearBackgroundImage);
elements.backgroundImageInput.addEventListener('change', () => { const file = elements.backgroundImageInput.files[0]; if (file) readFileAsDataUrl(file, (dataUrl) => commit(() => { state.backgroundImage = dataUrl; })); elements.backgroundImageInput.value = ''; });
elements.artBackgroundColorInput.addEventListener('change', () => commit(() => { state.backgroundColor = elements.artBackgroundColorInput.value; }));
elements.artBackgroundOverlayColorInput.addEventListener('change', () => commit(() => { state.backgroundOverlayColor = elements.artBackgroundOverlayColorInput.value; }));
elements.artBackgroundImageOpacityInput.addEventListener('input', () => { elements.artBackgroundImageOpacityValue.value = `${elements.artBackgroundImageOpacityInput.value}%`; });
elements.artBackgroundOverlayOpacityInput.addEventListener('input', () => { elements.artBackgroundOverlayOpacityValue.value = `${elements.artBackgroundOverlayOpacityInput.value}%`; });
elements.artBackgroundImageOpacityInput.addEventListener('change', () => commit(() => { state.backgroundImageOpacity = Number(elements.artBackgroundImageOpacityInput.value) / 100; }));
elements.artBackgroundOverlayOpacityInput.addEventListener('change', () => commit(() => { state.backgroundOverlayOpacity = Number(elements.artBackgroundOverlayOpacityInput.value) / 100; }));
elements.addTextButton.addEventListener('click', () => addLayer('text')); elements.addRectButton.addEventListener('click', () => addLayer('rect')); elements.addSquareButton.addEventListener('click', () => addLayer('rect', '', 'Outline square', 1, { widthCm: 20, heightCm: 20, noFill: true, strokeWidthCm: .5 })); elements.addCircleButton.addEventListener('click', () => addLayer('circle')); elements.addLineButton.addEventListener('click', () => addLayer('line'));
elements.addArrowButton.addEventListener('click', () => addLayer('arrow', '', 'Arrow'));
elements.addLogoButton.addEventListener('click', () => elements.logoInput.click());
elements.logoInput.addEventListener('change', () => { const file = elements.logoInput.files[0]; if (file) readFileAsDataUrl(file, (dataUrl) => { const probe = new Image(); probe.onload = () => addLayer('image', dataUrl, file.name, probe.naturalWidth / probe.naturalHeight); probe.onerror = () => addLayer('image', dataUrl, file.name); probe.src = dataUrl; }); elements.logoInput.value = ''; });
[elements.layerNameInput, elements.layerVisibleInput, elements.layerTextInput, elements.layerXInput, elements.layerYInput, elements.layerWidthInput, elements.layerHeightInput, elements.layerFillInput, elements.layerNoFillInput, elements.layerStrokeInput, elements.layerStrokeWidthInput, elements.layerCornerRadiusInput, elements.layerFontSizeInput, elements.layerFontFamilyInput, elements.layerFontWeightInput, elements.layerTextAlignInput, elements.layerLockAspectInput, elements.layerRecolorInput, elements.layerTintInput, elements.layerRotationInput, elements.layerOpacityInput, elements.layerZInput].forEach((input) => input.addEventListener('change', updateSelectedLayer));
elements.layerDownButton.addEventListener('click', () => moveSelectedLayer(-1));
elements.layerUpButton.addEventListener('click', () => moveSelectedLayer(1));
elements.layerCopyButton.addEventListener('click', copySelectedLayer);
elements.layerPasteButton.addEventListener('click', pasteCopiedLayer);
elements.layerList.addEventListener('dragover', (event) => { if (draggingLayerId) event.preventDefault(); });
elements.layerList.addEventListener('drop', (event) => {
  if (!draggingLayerId || event.target !== elements.layerList) return;
  event.preventDefault();
  const top = layerStack()[0];
  reorderLayer(draggingLayerId, top?.id || 'track', false);
  draggingLayerId = null;
});
elements.deleteLayerButton.addEventListener('click', deleteSelectedLayer);
elements.artGrid.addEventListener('pointermove', moveArtDrag);
elements.artGrid.addEventListener('pointerup', endArtDrag);
elements.artGrid.addEventListener('pointercancel', endArtDrag);
elements.setStartButton.addEventListener('click', () => setGridActionMode(gridActionMode === 'start' ? 'place' : 'start'));
elements.setFinishButton.addEventListener('click', () => setGridActionMode(gridActionMode === 'finish' ? 'place' : 'finish'));
elements.planRouteButton.addEventListener('click', () => planSimulationRoute()); elements.runSimulationButton.addEventListener('click', runSimulation); elements.pauseSimulationButton.addEventListener('click', pauseSimulation); elements.resetSimulationButton.addEventListener('click', resetSimulation);
elements.robotSizeInput.addEventListener('change', () => applySimulationParameter(elements.robotSizeInput, 'robotSizeCm', 5, 100, 'Robot size'));
elements.robotSpeedInput.addEventListener('change', () => applySimulationParameter(elements.robotSpeedInput, 'robotPwm', 0, 255, 'Base speed'));
elements.robotKpInput.addEventListener('change', () => applySimulationParameter(elements.robotKpInput, 'robotKp', 0, 2, 'kP'));
elements.robotKdInput.addEventListener('change', () => applySimulationParameter(elements.robotKdInput, 'robotKd', 0, 2, 'kD'));
elements.robotWheelSpeedInput.addEventListener('change', () => applySimulationParameter(elements.robotWheelSpeedInput, 'maxWheelSpeedCmS', 5, 200, 'Wheel speed at 255 PWM'));
elements.robotWheelbaseInput.addEventListener('change', () => applySimulationParameter(elements.robotWheelbaseInput, 'wheelbaseCm', 5, 50, 'Wheel spacing'));
elements.robotSensorSpanInput.addEventListener('change', () => applySimulationParameter(elements.robotSensorSpanInput, 'sensorSpanCm', 2, 30, 'Sensor span'));
elements.startHeadingInput.addEventListener('change', () => commit(() => { state.startHeading = elements.startHeadingInput.value; }));
elements.finishHeadingInput.addEventListener('change', () => commit(() => { state.finishHeading = elements.finishHeadingInput.value; }));
elements.simulationModeInput.addEventListener('change', () => { invalidateSimulationPlan(); gridActionMode = 'place'; updateSimulationControls(); renderGrid(elements.testGrid, elements.testViewport, { simulationView: true }); setSimulationStatus(elements.simulationModeInput.value === 'advanced' ? 'Choose start and finish' : 'Choose a start tile', elements.simulationModeInput.value === 'advanced' ? 'The planner uses the selected entry and exit headings.' : 'The start arrow removes ambiguity at the first marker.'); });
window.addEventListener('resize', () => renderAll());
window.addEventListener('pageshow', () => { syncSettingsInputs(); renderAll(); });
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && artPreviewMode) { setArtPreviewMode(false); return; }
  const editable = ['INPUT','SELECT','TEXTAREA'].includes(event.target.tagName);
  if (!editable && activePage === 'art' && (event.metaKey || event.ctrlKey)) {
    if (event.key.toLowerCase() === 'c' && selectedLayerId) { event.preventDefault(); copySelectedLayer(); return; }
    if (event.key.toLowerCase() === 'v' && copiedLayer) { event.preventDefault(); pasteCopiedLayer(); return; }
  }
  if (!editable && activePage === 'art' && selectedLayerId && (event.key === 'Delete' || event.key === 'Backspace')) {
    event.preventDefault();
    deleteSelectedLayer();
    return;
  }
  if (!editable && activePage === 'map' && /^[1-9]$/.test(event.key)) {
    event.preventDefault();
    selectTile(state.shortcuts[event.key]);
    return;
  }
  const modifier = event.metaKey || event.ctrlKey;
  if (!modifier || event.key.toLowerCase() !== 'z') return;
  event.preventDefault();
  if (event.shiftKey) redo(); else undo();
});

initializePaletteGroups();
const printFontsReady = loadPrintFonts();
syncSettingsInputs();
renderAll();
requestAnimationFrame(syncSettingsInputs);
