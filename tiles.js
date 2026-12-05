(function exposeTileLibrary(root, factory) {
  const library = factory();
  if (typeof module === 'object' && module.exports) module.exports = library;
  if (root) root.LineTiles = library;
})(typeof window !== 'undefined' ? window : globalThis, function createTileLibrary() {
  const tiles = [
    { id: 'smart', name: 'Smart connector', group: 'Utility', path: 'M 18 50 H 82 M 66 34 L 82 50 L 66 66', ports: [], tool: true },
    { id: 'empty', name: 'Empty', group: 'Utility', path: '', ports: [] },
    { id: 'straight-h', name: 'Straight horizontal', group: 'Essentials', path: 'M 0 50 L 100 50', ports: [[0, 50], [100, 50]] },
    { id: 'straight-v', name: 'Straight vertical', group: 'Essentials', path: 'M 50 0 L 50 100', ports: [[50, 0], [50, 100]] },
    { id: 'broken-h', name: 'Broken line horizontal', group: 'Essentials', path: 'M 0 50 H 100', ports: [[0, 50], [100, 50]], dashed: true },
    { id: 'broken-v', name: 'Broken line vertical', group: 'Essentials', path: 'M 50 0 V 100', ports: [[50, 0], [50, 100]], dashed: true },
    { id: 'broken-half-right', name: 'Half broken on right edge', group: 'Essentials', path: 'M 0 50 H 100', ports: [[0, 50], [100, 50]], brokenHalf: 'right' },
    { id: 'broken-half-left', name: 'Half broken on left edge', group: 'Essentials', path: 'M 0 50 H 100', ports: [[0, 50], [100, 50]], brokenHalf: 'left' },
    { id: 'broken-half-bottom', name: 'Half broken on bottom edge', group: 'Essentials', path: 'M 50 0 V 100', ports: [[50, 0], [50, 100]], brokenHalf: 'bottom' },
    { id: 'broken-half-top', name: 'Half broken on top edge', group: 'Essentials', path: 'M 50 0 V 100', ports: [[50, 0], [50, 100]], brokenHalf: 'top' },
    { id: 'start-marker-h', name: 'Start marker horizontal', group: 'Essentials', path: 'M 0 50 H 100 M 50 34 V 66', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [50, 50], [100, 50]] },
    { id: 'start-marker-v', name: 'Start marker vertical', group: 'Essentials', path: 'M 50 0 V 100 M 34 50 H 66', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [50, 50], [50, 100]] },
    { id: 'obstacle-box-h', name: 'Box left → right', group: 'Obstacle paths', path: 'M 0 50 H 25 M 75 50 H 100 M 25 25 H 75 V 75 H 25 Z', ports: [[0, 50], [100, 50]] },
    { id: 'obstacle-box-v', name: 'Box top → bottom', group: 'Obstacle paths', path: 'M 50 0 V 25 M 50 75 V 100 M 25 25 H 75 V 75 H 25 Z', ports: [[50, 0], [50, 100]] },
    { id: 'obstacle-half-right', name: 'Half box on right edge', group: 'Obstacle paths', path: 'M 0 50 H 75 M 75 25 H 100 M 75 25 V 75 M 75 75 H 100', ports: [[0, 50]] },
    { id: 'obstacle-half-left', name: 'Half box on left edge', group: 'Obstacle paths', path: 'M 25 50 H 100 M 0 25 H 25 M 25 25 V 75 M 0 75 H 25', ports: [[100, 50]] },
    { id: 'obstacle-half-bottom', name: 'Half box on bottom edge', group: 'Obstacle paths', path: 'M 50 0 V 75 M 25 75 V 100 M 25 75 H 75 M 75 75 V 100', ports: [[50, 0]] },
    { id: 'obstacle-half-top', name: 'Half box on top edge', group: 'Obstacle paths', path: 'M 50 25 V 100 M 25 0 V 25 M 25 25 H 75 M 75 0 V 25', ports: [[50, 100]] },
    { id: 'obstacle-cap-left', name: 'T cap on left', group: 'Obstacle paths', path: 'M 0 50 H 100 M 0 33.333 V 66.667', ports: [[100, 50]] },
    { id: 'obstacle-cap-right', name: 'T cap on right', group: 'Obstacle paths', path: 'M 0 50 H 100 M 100 33.333 V 66.667', ports: [[0, 50]] },
    { id: 'obstacle-cap-top', name: 'T cap on top', group: 'Obstacle paths', path: 'M 50 0 V 100 M 33.333 0 H 66.667', ports: [[50, 100]] },
    { id: 'obstacle-cap-bottom', name: 'T cap on bottom', group: 'Obstacle paths', path: 'M 50 0 V 100 M 33.333 100 H 66.667', ports: [[50, 0]] },
    { id: 'obstacle-box', name: 'Legacy four-sided box', group: 'Legacy', path: 'M 0 50 H 25 M 75 50 H 100 M 50 0 V 25 M 50 75 V 100 M 25 25 H 75 V 75 H 25 Z', ports: [[0, 50], [100, 50], [50, 0], [50, 100]], hidden: true },
    { id: 'obstacle-cap-h', name: 'Legacy double horizontal cap', group: 'Legacy', path: 'M 0 50 H 100 M 0 33.333 V 66.667 M 100 33.333 V 66.667', ports: [[0, 50], [100, 50]], hidden: true },
    { id: 'obstacle-cap-v', name: 'Legacy double vertical cap', group: 'Legacy', path: 'M 50 0 V 100 M 33.333 0 H 66.667 M 33.333 100 H 66.667', ports: [[50, 0], [50, 100]], hidden: true },
    { id: 'diagonal-rise', name: 'Corner diagonal +45°', group: 'Diagonal paths', path: 'M 0 100 L 100 0', ports: [[0, 100], [100, 0]] },
    { id: 'diagonal-fall', name: 'Corner diagonal −45°', group: 'Diagonal paths', path: 'M 0 0 L 100 100', ports: [[0, 0], [100, 100]] },
    { id: 'elbow-tr', name: 'Right angle top → right', group: 'Right angles', path: 'M 50 0 V 50 H 100', ports: [[50, 0], [100, 50]] },
    { id: 'elbow-br', name: 'Right angle bottom → right', group: 'Right angles', path: 'M 50 100 V 50 H 100', ports: [[50, 100], [100, 50]] },
    { id: 'elbow-bl', name: 'Right angle bottom → left', group: 'Right angles', path: 'M 50 100 V 50 H 0', ports: [[50, 100], [0, 50]] },
    { id: 'elbow-tl', name: 'Right angle top → left', group: 'Right angles', path: 'M 50 0 V 50 H 0', ports: [[50, 0], [0, 50]] },
    { id: 'u-bottom', name: 'Half box toward bottom', group: 'Right angles', path: 'M 0 50 V 100 H 100 V 50', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [0, 100], [100, 100], [100, 50]] },
    { id: 'u-top', name: 'Half box toward top', group: 'Right angles', path: 'M 0 50 V 0 H 100 V 50', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [0, 0], [100, 0], [100, 50]] },
    { id: 'u-left', name: 'Half box toward left', group: 'Right angles', path: 'M 50 0 H 0 V 100 H 50', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [0, 0], [0, 100], [50, 100]] },
    { id: 'u-right', name: 'Half box toward right', group: 'Right angles', path: 'M 50 0 H 100 V 100 H 50', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [100, 0], [100, 100], [50, 100]] },
    { id: 'u-bottom-center', name: 'Half box bottom + center line', group: 'Right angles', subgroup: 'Center line', path: 'M 0 50 V 100 H 100 V 50 M 0 50 H 100', ports: [[0, 50], [100, 50]], routeTileIds: ['u-bottom', 'straight-h'] },
    { id: 'u-top-center', name: 'Half box top + center line', group: 'Right angles', subgroup: 'Center line', path: 'M 0 50 V 0 H 100 V 50 M 0 50 H 100', ports: [[0, 50], [100, 50]], routeTileIds: ['u-top', 'straight-h'] },
    { id: 'u-left-center', name: 'Half box left + center line', group: 'Right angles', subgroup: 'Center line', path: 'M 50 0 H 0 V 100 H 50 M 50 0 V 100', ports: [[50, 0], [50, 100]], routeTileIds: ['u-left', 'straight-v'] },
    { id: 'u-right-center', name: 'Half box right + center line', group: 'Right angles', subgroup: 'Center line', path: 'M 50 0 H 100 V 100 H 50 M 50 0 V 100', ports: [[50, 0], [50, 100]], routeTileIds: ['u-right', 'straight-v'] },
    { id: 'u-bottom-broken', name: 'Half box bottom + broken center', group: 'Right angles', subgroup: 'Broken center', path: 'M 0 50 V 100 H 100 V 50 M 0 50 H 100', ports: [[0, 50], [100, 50]], routeTileIds: ['u-bottom', 'straight-h'], brokenCenter: true },
    { id: 'u-top-broken', name: 'Half box top + broken center', group: 'Right angles', subgroup: 'Broken center', path: 'M 0 50 V 0 H 100 V 50 M 0 50 H 100', ports: [[0, 50], [100, 50]], routeTileIds: ['u-top', 'straight-h'], brokenCenter: true },
    { id: 'u-left-broken', name: 'Half box left + broken center', group: 'Right angles', subgroup: 'Broken center', path: 'M 50 0 H 0 V 100 H 50 M 50 0 V 100', ports: [[50, 0], [50, 100]], routeTileIds: ['u-left', 'straight-v'], brokenCenter: true },
    { id: 'u-right-broken', name: 'Half box right + broken center', group: 'Right angles', subgroup: 'Broken center', path: 'M 50 0 H 100 V 100 H 50 M 50 0 V 100', ports: [[50, 0], [50, 100]], routeTileIds: ['u-right', 'straight-v'], brokenCenter: true },
    { id: 'curve-in-tr', name: 'Inward top → right', group: 'Curves', subgroup: 'Inward', path: 'M 50 0 A 50 50 0 0 0 100 50', ports: [[50, 0], [100, 50]] },
    { id: 'curve-in-br', name: 'Inward bottom → right', group: 'Curves', subgroup: 'Inward', path: 'M 50 100 A 50 50 0 0 1 100 50', ports: [[50, 100], [100, 50]] },
    { id: 'curve-in-bl', name: 'Inward bottom → left', group: 'Curves', subgroup: 'Inward', path: 'M 50 100 A 50 50 0 0 0 0 50', ports: [[50, 100], [0, 50]] },
    { id: 'curve-in-tl', name: 'Inward top → left', group: 'Curves', subgroup: 'Inward', path: 'M 50 0 A 50 50 0 0 1 0 50', ports: [[50, 0], [0, 50]] },
    { id: 'curve-tr', name: 'Legacy outward top → right', group: 'Legacy', subgroup: 'Outward', path: 'M 50 0 A 50 50 0 0 1 100 50', ports: [[50, 0], [100, 50]], hidden: true },
    { id: 'curve-br', name: 'Legacy outward bottom → right', group: 'Legacy', subgroup: 'Outward', path: 'M 50 100 A 50 50 0 0 0 100 50', ports: [[50, 100], [100, 50]], hidden: true },
    { id: 'curve-bl', name: 'Legacy outward bottom → left', group: 'Legacy', subgroup: 'Outward', path: 'M 50 100 A 50 50 0 0 1 0 50', ports: [[50, 100], [0, 50]], hidden: true },
    { id: 'curve-tl', name: 'Legacy outward top → left', group: 'Legacy', subgroup: 'Outward', path: 'M 50 0 A 50 50 0 0 0 0 50', ports: [[50, 0], [0, 50]], hidden: true },
    { id: 'turn-tr', name: 'Diagonal top ↔ right', group: 'Diagonal paths', path: 'M 50 0 L 100 50', ports: [[50, 0], [100, 50]] },
    { id: 'turn-br', name: 'Diagonal bottom ↔ right', group: 'Diagonal paths', path: 'M 50 100 L 100 50', ports: [[50, 100], [100, 50]] },
    { id: 'turn-bl', name: 'Diagonal bottom ↔ left', group: 'Diagonal paths', path: 'M 50 100 L 0 50', ports: [[50, 100], [0, 50]] },
    { id: 'turn-tl', name: 'Diagonal top ↔ left', group: 'Diagonal paths', path: 'M 50 0 L 0 50', ports: [[50, 0], [0, 50]] },
    { id: 'double-curve-tr-bl', name: 'Double curve ↗ ↙', group: 'Curves', subgroup: 'Double', path: 'M 50 0 A 50 50 0 0 0 100 50 M 50 100 A 50 50 0 0 0 0 50', ports: [[50, 0], [100, 50], [50, 100], [0, 50]], routeTileIds: ['curve-in-tr', 'curve-in-bl'] },
    { id: 'double-curve-br-tl', name: 'Double curve ↘ ↖', group: 'Curves', subgroup: 'Double', path: 'M 50 100 A 50 50 0 0 1 100 50 M 50 0 A 50 50 0 0 1 0 50', ports: [[50, 100], [100, 50], [50, 0], [0, 50]], routeTileIds: ['curve-in-br', 'curve-in-tl'] },
    { id: 'double-angle-tr-bl', name: 'Double right angle ↗ ↙', group: 'Right angles', subgroup: 'Double', path: 'M 50 0 V 50 H 100 M 50 100 V 50 H 0', ports: [[50, 0], [100, 50], [50, 100], [0, 50]], routeTileIds: ['elbow-tr', 'elbow-bl'] },
    { id: 'double-angle-br-tl', name: 'Double right angle ↘ ↖', group: 'Right angles', subgroup: 'Double', path: 'M 50 100 V 50 H 100 M 50 0 V 50 H 0', ports: [[50, 100], [100, 50], [50, 0], [0, 50]], routeTileIds: ['elbow-br', 'elbow-tl'] },
    { id: 'double-diagonal-tr-bl', name: 'Double diagonal ↗ ↙', group: 'Diagonal paths', subgroup: 'Double', path: 'M 50 0 L 100 50 M 50 100 L 0 50', ports: [[50, 0], [100, 50], [50, 100], [0, 50]], routeTileIds: ['turn-tr', 'turn-bl'] },
    { id: 'double-diagonal-br-tl', name: 'Double diagonal ↘ ↖', group: 'Diagonal paths', subgroup: 'Double', path: 'M 50 100 L 100 50 M 50 0 L 0 50', ports: [[50, 100], [100, 50], [50, 0], [0, 50]], routeTileIds: ['turn-br', 'turn-tl'] },
    { id: 'wave-up', name: 'Gentle bend up', group: 'Waves', path: 'M 0 50 C 25 50 25 35 50 35 C 75 35 75 50 100 50', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [15, 46], [25, 42.5], [50, 35], [75, 42.5], [85, 46], [100, 50]] },
    { id: 'wave-down', name: 'Gentle bend down', group: 'Waves', path: 'M 0 50 C 25 50 25 65 50 65 C 75 65 75 50 100 50', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [15, 54], [25, 57.5], [50, 65], [75, 57.5], [85, 54], [100, 50]] },
    { id: 'wave-left', name: 'Gentle bend left', group: 'Waves', path: 'M 50 0 C 50 25 35 25 35 50 C 35 75 50 75 50 100', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [46, 15], [42.5, 25], [35, 50], [42.5, 75], [46, 85], [50, 100]] },
    { id: 'wave-right', name: 'Gentle bend right', group: 'Waves', path: 'M 50 0 C 50 25 65 25 65 50 C 65 75 50 75 50 100', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [54, 15], [57.5, 25], [65, 50], [57.5, 75], [54, 85], [50, 100]] },
    { id: 'v-bottom', name: 'V toward bottom', group: 'Zigzags', subgroup: 'V', path: 'M 0 50 L 50 100 L 100 50', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [50, 100], [100, 50]] },
    { id: 'v-top', name: 'V toward top', group: 'Zigzags', subgroup: 'V', path: 'M 0 50 L 50 0 L 100 50', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [50, 0], [100, 50]] },
    { id: 'v-right', name: 'V toward right', group: 'Zigzags', subgroup: 'V', path: 'M 50 0 L 100 50 L 50 100', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [100, 50], [50, 100]] },
    { id: 'v-left', name: 'V toward left', group: 'Zigzags', subgroup: 'V', path: 'M 50 0 L 0 50 L 50 100', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [0, 50], [50, 100]] },
    { id: 'zigzag-h', name: 'Zigzag horizontal', group: 'Zigzags', path: 'M 0 50 L 25 25 L 50 75 L 75 25 L 100 50', ports: [[0, 50], [100, 50]], routePoints: [[0, 50], [25, 25], [50, 75], [75, 25], [100, 50]] },
    { id: 'zigzag-v', name: 'Zigzag vertical', group: 'Zigzags', path: 'M 50 0 L 25 25 L 75 50 L 25 75 L 50 100', ports: [[50, 0], [50, 100]], routePoints: [[50, 0], [25, 25], [75, 50], [25, 75], [50, 100]] },
    { id: 't-top', name: 'T with top branch', group: 'Junctions', path: 'M 0 50 H 100 M 50 50 V 0', ports: [[0, 50], [100, 50], [50, 0]] },
    { id: 't-right', name: 'T with right branch', group: 'Junctions', path: 'M 50 0 V 100 M 50 50 H 100', ports: [[50, 0], [50, 100], [100, 50]] },
    { id: 't-bottom', name: 'T with bottom branch', group: 'Junctions', path: 'M 0 50 H 100 M 50 50 V 100', ports: [[0, 50], [100, 50], [50, 100]] },
    { id: 't-left', name: 'T with left branch', group: 'Junctions', path: 'M 50 0 V 100 M 50 50 H 0', ports: [[50, 0], [50, 100], [0, 50]] },
    { id: 'cross', name: 'Four-way crossing', group: 'Junctions', path: 'M 0 50 H 100 M 50 0 V 100', ports: [[0, 50], [100, 50], [50, 0], [50, 100]] },
    { id: 'diagonal-cross', name: 'Diagonal crossing', group: 'Junctions', path: 'M 0 0 L 100 100 M 0 100 L 100 0', ports: [[0, 0], [100, 100], [0, 100], [100, 0]] },
    { id: 'eight-way', name: 'Eight-way crossing', group: 'Junctions', path: 'M 0 50 H 100 M 50 0 V 100 M 0 0 L 100 100 M 0 100 L 100 0', ports: [[0, 50], [100, 50], [50, 0], [50, 100], [0, 0], [100, 100], [0, 100], [100, 0]] }
  ];

  const byId = Object.fromEntries(tiles.map((tile) => [tile.id, tile]));

  function portKey(column, row, port) {
    const x = column * 100 + port[0];
    const y = row * 100 + port[1];
    return `${x}:${y}`;
  }

  function connectionMap(cells, columns) {
    const map = new Map();
    cells.forEach((tileId, index) => {
      const tile = byId[tileId] || byId.empty;
      const column = index % columns;
      const row = Math.floor(index / columns);
      tile.ports.forEach((port) => {
        const key = portKey(column, row, port);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({ index, port });
      });
    });
    return map;
  }

  function openPorts(cells, columns) {
    const map = connectionMap(cells, columns);
    return [...map.entries()]
      .filter(([, matches]) => matches.length === 1)
      .map(([key, matches]) => ({ key, ...matches[0] }));
  }

  function portSignature(ports) {
    return ports.map(([x, y]) => `${x}:${y}`).sort().join('|');
  }

  function singleCurvePath(tileId, radiusUnits) {
    const radius = Math.max(1, Math.min(50, radiusUnits));
    const near = 50 - radius;
    const far = 50 + radius;
    const paths = {
      'curve-in-tr': `M 50 0 V ${near} A ${radius} ${radius} 0 0 0 ${far} 50 H 100`,
      'curve-in-br': `M 50 100 V ${far} A ${radius} ${radius} 0 0 1 ${far} 50 H 100`,
      'curve-in-bl': `M 50 100 V ${far} A ${radius} ${radius} 0 0 0 ${near} 50 H 0`,
      'curve-in-tl': `M 50 0 V ${near} A ${radius} ${radius} 0 0 1 ${near} 50 H 0`
    };
    return paths[tileId] || null;
  }

  function wavePath(tileId, depthUnits) {
    const depth = Math.max(1, Math.min(50, depthUnits));
    const near = 50 - depth, far = 50 + depth;
    const paths = {
      'wave-up': `M 0 50 C 25 50 25 ${near} 50 ${near} C 75 ${near} 75 50 100 50`,
      'wave-down': `M 0 50 C 25 50 25 ${far} 50 ${far} C 75 ${far} 75 50 100 50`,
      'wave-left': `M 50 0 C 50 25 ${near} 25 ${near} 50 C ${near} 75 50 75 50 100`,
      'wave-right': `M 50 0 C 50 25 ${far} 25 ${far} 50 C ${far} 75 50 75 50 100`
    };
    return paths[tileId] || null;
  }

  function pathForTile(tileOrId, radiusRatio = null) {
    const tile = typeof tileOrId === 'string' ? byId[tileOrId] : tileOrId;
    if (!tile) return '';
    if (tile.id.startsWith('obstacle-half-')) {
      const half = Math.max(.5, Math.min(50, (radiusRatio ?? .5) * 50));
      const near = 50 - half, far = 50 + half;
      const paths = {
        'obstacle-half-right': `M 0 50 H ${100 - half} M ${100 - half} ${near} H 100 M ${100 - half} ${near} V ${far} M ${100 - half} ${far} H 100`,
        'obstacle-half-left': `M ${half} 50 H 100 M 0 ${near} H ${half} M ${half} ${near} V ${far} M 0 ${far} H ${half}`,
        'obstacle-half-bottom': `M 50 0 V ${100 - half} M ${near} ${100 - half} V 100 M ${near} ${100 - half} H ${far} M ${far} ${100 - half} V 100`,
        'obstacle-half-top': `M 50 ${half} V 100 M ${near} 0 V ${half} M ${near} ${half} H ${far} M ${far} 0 V ${half}`
      };
      return paths[tile.id];
    }
    if (tile.id === 'obstacle-box-h' || tile.id === 'obstacle-box-v') {
      const half = Math.max(.5, Math.min(50, (radiusRatio ?? .5) * 50));
      const near = 50 - half, far = 50 + half;
      const connectors = near <= .001 ? '' : tile.id === 'obstacle-box-h' ? `M 0 50 H ${near} M ${far} 50 H 100` : `M 50 0 V ${near} M 50 ${far} V 100`;
      return `${connectors} M ${near} ${near} H ${far} V ${far} H ${near} Z`.trim();
    }
    if (['obstacle-cap-left', 'obstacle-cap-right', 'obstacle-cap-top', 'obstacle-cap-bottom'].includes(tile.id)) {
      const half = Math.max(.5, Math.min(50, (radiusRatio ?? (1 / 3)) * 50));
      const near = 50 - half, far = 50 + half;
      const cap = { 'obstacle-cap-left': `M 0 ${near} V ${far}`, 'obstacle-cap-right': `M 100 ${near} V ${far}`, 'obstacle-cap-top': `M ${near} 0 H ${far}`, 'obstacle-cap-bottom': `M ${near} 100 H ${far}` }[tile.id];
      return `${tile.id.endsWith('left') || tile.id.endsWith('right') ? 'M 0 50 H 100' : 'M 50 0 V 100'} ${cap}`;
    }
    if (tile.id === 'obstacle-box') {
      const half = Math.max(.5, Math.min(50, (radiusRatio ?? .5) * 50));
      const near = 50 - half, far = 50 + half;
      return `M 0 50 H ${near} M ${far} 50 H 100 M 50 0 V ${near} M 50 ${far} V 100 M ${near} ${near} H ${far} V ${far} H ${near} Z`;
    }
    if (tile.id === 'obstacle-cap-h' || tile.id === 'obstacle-cap-v') {
      const half = Math.max(.5, Math.min(50, (radiusRatio ?? (1 / 3)) * 50));
      const near = 50 - half, far = 50 + half;
      return tile.id === 'obstacle-cap-h' ? `M 0 50 H 100 M 0 ${near} V ${far} M 100 ${near} V ${far}` : `M 50 0 V 100 M ${near} 0 H ${far} M ${near} 100 H ${far}`;
    }
    const radiusUnits = Math.max(1, Math.min(50, (radiusRatio ?? (tile.group === 'Waves' ? .15 : .5)) * 100));
    const wave = wavePath(tile.id, radiusUnits);
    if (wave) return wave;
    const single = singleCurvePath(tile.id, radiusUnits);
    if (single) return single;
    if (tile.id === 'double-curve-tr-bl') return `${singleCurvePath('curve-in-tr', radiusUnits)} ${singleCurvePath('curve-in-bl', radiusUnits)}`;
    if (tile.id === 'double-curve-br-tl') return `${singleCurvePath('curve-in-br', radiusUnits)} ${singleCurvePath('curve-in-tl', radiusUnits)}`;
    return tile.path;
  }

  function smartTileForPorts(ports, cornerStyle = 'inward') {
    if (ports.length === 0) return null;
    if (ports.length === 1) {
      const extensions = {
        '50:0': 'straight-v',
        '50:100': 'straight-v',
        '0:50': 'straight-h',
        '100:50': 'straight-h',
        '0:0': 'diagonal-fall',
        '100:100': 'diagonal-fall',
        '0:100': 'diagonal-rise',
        '100:0': 'diagonal-rise'
      };
      return extensions[portSignature(ports)] || null;
    }

    const signature = portSignature(ports);
    const candidates = tiles.filter((tile) => !tile.tool && tile.path && portSignature(tile.ports) === signature);
    if (candidates.length === 0) return null;
    if (ports.length >= 3) {
      return (candidates.find((tile) => tile.group === 'Junctions') || candidates[0]).id;
    }
    const preferredGroup = {
      inward: 'Curves',
      outward: 'Curves',
      round: 'Curves',
      square: 'Right angles',
      chamfer: 'Diagonal paths'
    }[cornerStyle];
    const preferred = candidates.find((tile) => tile.group === preferredGroup
      && (cornerStyle !== 'inward' || tile.subgroup === 'Inward')
      && (cornerStyle !== 'outward' || tile.subgroup === 'Outward'));
    return (preferred || candidates[0]).id;
  }

  return { tiles, byId, portKey, connectionMap, openPorts, smartTileForPorts, pathForTile };
});
