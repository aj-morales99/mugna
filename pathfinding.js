(function exposePathfinding(root, factory) {
  const library = factory();
  if (typeof module === 'object' && module.exports) module.exports = library;
  if (root) root.LinePathfinding = library;
})(typeof window !== 'undefined' ? window : globalThis, function createPathfindingLibrary() {
  const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

  function roundCurvePoints(tileId, steps = 8, radiusRatio = .5) {
    const radius = Math.max(1, Math.min(50, radiusRatio * 100));
    const near = 50 - radius;
    const far = 50 + radius;
    const adjustable = {
      'curve-in-tr': { start: [50, 0], arcStart: [50, near], center: [far, near], angles: [180, 90], arcEnd: [far, 50], end: [100, 50] },
      'curve-in-br': { start: [50, 100], arcStart: [50, far], center: [far, far], angles: [180, 270], arcEnd: [far, 50], end: [100, 50] },
      'curve-in-bl': { start: [50, 100], arcStart: [50, far], center: [near, far], angles: [0, -90], arcEnd: [near, 50], end: [0, 50] },
      'curve-in-tl': { start: [50, 0], arcStart: [50, near], center: [near, near], angles: [0, 90], arcEnd: [near, 50], end: [0, 50] }
    };
    if (adjustable[tileId]) {
      const curve = adjustable[tileId];
      const arc = Array.from({ length: steps + 1 }, (_, index) => {
        const degrees = curve.angles[0] + (curve.angles[1] - curve.angles[0]) * index / steps;
        const radians = degrees * Math.PI / 180;
        return [curve.center[0] + Math.cos(radians) * radius, curve.center[1] + Math.sin(radians) * radius];
      });
      return [curve.start, ...arc, curve.end].filter((point, index, points) => index === 0 || point[0] !== points[index - 1][0] || point[1] !== points[index - 1][1]);
    }
    const curves = {
      'curve-tr': { center: [50, 50], angles: [-90, 0] },
      'curve-br': { center: [50, 50], angles: [90, 0] },
      'curve-bl': { center: [50, 50], angles: [90, 180] },
      'curve-tl': { center: [50, 50], angles: [-90, -180] }
    };
    const curve = curves[tileId];
    if (!curve) return null;
    return Array.from({ length: steps + 1 }, (_, index) => {
      const degrees = curve.angles[0] + (curve.angles[1] - curve.angles[0]) * index / steps;
      const radians = degrees * Math.PI / 180;
      return [curve.center[0] + Math.cos(radians) * 50, curve.center[1] + Math.sin(radians) * 50];
    });
  }

  function routePoints(tile, radiusRatio = null) {
    if (tile.ports.length !== 2) return null;
    if (tile.id.startsWith('wave-')) {
      const depth = Math.max(1, Math.min(50, (radiusRatio ?? .15) * 100));
      const near = 50 - depth, far = 50 + depth;
      const segments = {
        'wave-up': [[[0,50],[25,50],[25,near],[50,near]], [[50,near],[75,near],[75,50],[100,50]]],
        'wave-down': [[[0,50],[25,50],[25,far],[50,far]], [[50,far],[75,far],[75,50],[100,50]]],
        'wave-left': [[[50,0],[50,25],[near,25],[near,50]], [[near,50],[near,75],[50,75],[50,100]]],
        'wave-right': [[[50,0],[50,25],[far,25],[far,50]], [[far,50],[far,75],[50,75],[50,100]]]
      }[tile.id];
      const cubic = (points, t) => [0, 1].map((axis) => (1-t)**3 * points[0][axis] + 3*(1-t)**2*t*points[1][axis] + 3*(1-t)*t*t*points[2][axis] + t**3*points[3][axis]);
      return segments.flatMap((segment, segmentIndex) => Array.from({ length: 9 }, (_, i) => cubic(segment, i / 8)).slice(segmentIndex ? 1 : 0));
    }
    if (Array.isArray(tile.routePoints)) return tile.routePoints;
    const curve = roundCurvePoints(tile.id, 8, radiusRatio ?? .5);
    if (curve) return curve;
    if (tile.group === 'Square 90°') return [tile.ports[0], [50, 50], tile.ports[1]];
    return [tile.ports[0], midpoint(tile.ports[0], tile.ports[1]), tile.ports[1]];
  }

  function buildGraph(cells, columns, tileLookup, options = {}) {
    const nodes = new Map();
    const adjacency = new Map();
    const cellAnchors = new Map();
    const edges = [];
    const edgeKeys = new Set();
    let edgeCount = 0;

    const ensureNode = (id, x, y) => {
      if (!nodes.has(id)) nodes.set(id, { id, x, y });
      if (!adjacency.has(id)) adjacency.set(id, new Map());
      return id;
    };

    const addEdge = (from, to) => {
      if (from === to) return;
      const weight = distance(nodes.get(from), nodes.get(to));
      adjacency.get(from).set(to, weight);
      adjacency.get(to).set(from, weight);
      const key = [from, to].sort().join('|');
      if (!edgeKeys.has(key)) {
        edgeKeys.add(key);
        edges.push({ from, to, weight });
        edgeCount += 1;
      }
    };

    cells.forEach((tileId, index) => {
      const tile = tileLookup[tileId];
      if (!tile || tile.tool || !tile.path || tile.ports.length === 0) return;
      const column = index % columns;
      const row = Math.floor(index / columns);
      const globalPoint = ([x, y]) => ({ x: column * 100 + x, y: row * 100 + y });
      const portId = ([x, y]) => `p:${column * 100 + x}:${row * 100 + y}`;

      if (tile.id.startsWith('obstacle-half-')) {
        const ratio = typeof options.curveRadiusRatioForCell === 'function'
          ? options.curveRadiusRatioForCell(index, tile)
          : options.curveRadiusRatios?.[index] ?? options.curveRadiusRatio ?? .5;
        const half = Math.max(.5, Math.min(50, ratio * 50));
        const near = 50 - ratio * 50, far = 50 + ratio * 50;
        const direction = tile.id.slice('obstacle-half-'.length);
        const geometry = {
          right: { outer: [0, 50], inner: [100 - half, 50], branches: [[[100 - half, near], [100, near]], [[100 - half, far], [100, far]]] },
          left: { outer: [100, 50], inner: [half, 50], branches: [[[half, near], [0, near]], [[half, far], [0, far]]] },
          bottom: { outer: [50, 0], inner: [50, 100 - half], branches: [[[near, 100 - half], [near, 100]], [[far, 100 - half], [far, 100]]] },
          top: { outer: [50, 100], inner: [50, half], branches: [[[near, half], [near, 0]], [[far, half], [far, 0]]] }
        }[direction];
        const outer = ensureNode(portId(geometry.outer), ...Object.values(globalPoint(geometry.outer)));
        const inner = ensureNode(`i:${index}:half-center`, ...Object.values(globalPoint(geometry.inner)));
        addEdge(outer, inner);
        geometry.branches.forEach(([cornerPoint, seamPoint], branch) => {
          const corner = ensureNode(`i:${index}:half-${branch}`, ...Object.values(globalPoint(cornerPoint)));
          const seam = ensureNode(portId(seamPoint), ...Object.values(globalPoint(seamPoint)));
          addEdge(inner, corner); addEdge(corner, seam);
        });
        cellAnchors.set(index, inner);
        return;
      }

      const routeTiles = tile.routeTileIds?.map((routeTileId) => tileLookup[routeTileId]).filter(Boolean)
        || (tile.ports.length === 2 ? [tile] : null);
      if (routeTiles) {
        const radiusRatio = typeof options.curveRadiusRatioForCell === 'function'
          ? options.curveRadiusRatioForCell(index, tile)
          : options.curveRadiusRatios?.[index] ?? options.curveRadiusRatio ?? .5;
        routeTiles.forEach((routeTile, routeIndex) => {
          const points = routePoints(routeTile, radiusRatio);
          const ids = points.map((point, pointIndex) => {
            const global = globalPoint(point);
            const isFirst = pointIndex === 0;
            const isLast = pointIndex === points.length - 1;
            return ensureNode(isFirst ? portId(routeTile.ports[0]) : isLast ? portId(routeTile.ports[1]) : `i:${index}:${routeIndex}:${pointIndex}`, global.x, global.y);
          });
          for (let pointIndex = 1; pointIndex < ids.length; pointIndex += 1) addEdge(ids[pointIndex - 1], ids[pointIndex]);
          if (!cellAnchors.has(index)) cellAnchors.set(index, ids[Math.floor(ids.length / 2)]);
        });
        return;
      }

      const centerId = ensureNode(`c:${index}`, column * 100 + 50, row * 100 + 50);
      cellAnchors.set(index, centerId);
      tile.ports.forEach((port) => {
        const global = globalPoint(port);
        const id = ensureNode(portId(port), global.x, global.y);
        addEdge(centerId, id);
      });
    });

    return { nodes, adjacency, cellAnchors, edges, edgeCount };
  }

  const entryPorts = {
    N: [50, 100], NE: [0, 100], E: [0, 50], SE: [0, 0],
    S: [50, 0], SW: [100, 0], W: [100, 50], NW: [100, 100]
  };

  const exitPorts = {
    N: [50, 0], NE: [100, 0], E: [100, 50], SE: [100, 100],
    S: [50, 100], SW: [0, 100], W: [0, 50], NW: [0, 0]
  };

  function portNodeForHeading(index, columns, heading, mode = 'entry') {
    const port = (mode === 'exit' ? exitPorts : entryPorts)[heading];
    if (!port || !Number.isInteger(index) || index < 0) return null;
    const column = index % columns;
    const row = Math.floor(index / columns);
    return `p:${column * 100 + port[0]}:${row * 100 + port[1]}`;
  }

  function dijkstra(graph, startId, finishId) {
    if (!graph.nodes.has(startId) || !graph.nodes.has(finishId)) return null;
    const distances = new Map([[startId, 0]]);
    const previous = new Map();
    const unvisited = new Set(graph.nodes.keys());

    while (unvisited.size) {
      let current = null;
      let currentDistance = Infinity;
      unvisited.forEach((id) => {
        const candidate = distances.get(id) ?? Infinity;
        if (candidate < currentDistance) {
          current = id;
          currentDistance = candidate;
        }
      });
      if (current === null || currentDistance === Infinity) break;
      unvisited.delete(current);
      if (current === finishId) break;
      (graph.adjacency.get(current) || new Map()).forEach((weight, neighbor) => {
        if (!unvisited.has(neighbor)) return;
        const alternative = currentDistance + weight;
        if (alternative < (distances.get(neighbor) ?? Infinity)) {
          distances.set(neighbor, alternative);
          previous.set(neighbor, current);
        }
      });
    }

    if (!distances.has(finishId)) return null;
    const nodeIds = [];
    let cursor = finishId;
    while (cursor !== undefined) {
      nodeIds.unshift(cursor);
      if (cursor === startId) break;
      cursor = previous.get(cursor);
    }
    if (nodeIds[0] !== startId) return null;
    return { nodeIds, points: nodeIds.map((id) => graph.nodes.get(id)), distance: distances.get(finishId) };
  }

  function componentNodes(graph, startId) {
    const visited = new Set();
    const queue = [startId];
    while (queue.length) {
      const current = queue.shift();
      if (visited.has(current)) continue;
      visited.add(current);
      (graph.adjacency.get(current) || new Map()).forEach((_weight, neighbor) => {
        if (!visited.has(neighbor)) queue.push(neighbor);
      });
    }
    return visited;
  }

  function traceLoop(graph, startId) {
    const nodeIds = [startId];
    const visitedEdges = new Set();
    let current = startId;
    let totalDistance = 0;
    const limit = Math.max(4, graph.edgeCount * 2 + 2);

    for (let step = 0; step < limit; step += 1) {
      const neighbors = [...(graph.adjacency.get(current) || new Map()).entries()];
      const next = neighbors.find(([neighbor]) => {
        const edgeId = [current, neighbor].sort().join('|');
        return !visitedEdges.has(edgeId);
      });
      if (!next) break;
      const [neighbor, weight] = next;
      visitedEdges.add([current, neighbor].sort().join('|'));
      nodeIds.push(neighbor);
      totalDistance += weight;
      current = neighbor;
      if (current === startId && nodeIds.length > 2) break;
    }
    return { nodeIds, points: nodeIds.map((id) => graph.nodes.get(id)), distance: totalDistance };
  }

  function basicRoute(graph, startId) {
    if (!graph.nodes.has(startId)) return null;
    const component = componentNodes(graph, startId);
    const endpoints = [...component].filter((id) => (graph.adjacency.get(id)?.size || 0) === 1);
    if (endpoints.length >= 2) {
      const fromStart = endpoints.map((id) => ({ id, route: dijkstra(graph, startId, id) })).filter((entry) => entry.route);
      fromStart.sort((a, b) => a.route.distance - b.route.distance);
      const first = fromStart[0]?.id;
      if (!first) return null;
      const candidates = endpoints.filter((id) => id !== first).map((id) => dijkstra(graph, first, id)).filter(Boolean);
      candidates.sort((a, b) => b.distance - a.distance);
      return candidates[0] || fromStart[0].route;
    }
    return traceLoop(graph, startId);
  }

  function routeFromStart(graph, startId) {
    if (!graph.nodes.has(startId)) return null;
    const component = componentNodes(graph, startId);
    const endpoints = [...component].filter((id) => id !== startId && (graph.adjacency.get(id)?.size || 0) === 1);
    if (endpoints.length) {
      const routes = endpoints.map((id) => dijkstra(graph, startId, id)).filter(Boolean);
      routes.sort((a, b) => b.distance - a.distance);
      return routes[0] || null;
    }
    return traceLoop(graph, startId);
  }

  function trimRouteToNode(route, startNodeId) {
    const index = route?.nodeIds?.indexOf(startNodeId) ?? -1;
    if (index < 0 || index >= route.nodeIds.length - 1) return route;
    const nodeIds = route.nodeIds.slice(index);
    const points = route.points.slice(index);
    const distance = points.slice(1).reduce((total, point, pointIndex) => total + Math.hypot(point.x - points[pointIndex].x, point.y - points[pointIndex].y), 0);
    return { ...route, nodeIds, points, distance };
  }

  function poseAtDistance(points, targetDistance) {
    if (!points.length) return null;
    if (points.length === 1) return { ...points[0], angle: 0 };
    let remaining = Math.max(0, targetDistance);
    for (let index = 1; index < points.length; index += 1) {
      const from = points[index - 1];
      const to = points[index];
      const segmentLength = distance(from, to);
      const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
      if (remaining <= segmentLength) {
        const ratio = segmentLength === 0 ? 0 : remaining / segmentLength;
        return { x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio, angle };
      }
      remaining -= segmentLength;
    }
    const from = points[points.length - 2];
    const to = points[points.length - 1];
    return { ...to, angle: Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI };
  }

  function pointToSegmentDistance(point, from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) return distance(point, from);
    const ratio = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared));
    return Math.hypot(point.x - (from.x + ratio * dx), point.y - (from.y + ratio * dy));
  }

  function segmentDistance(a, b, c, d) {
    return Math.min(
      pointToSegmentDistance(a, c, d),
      pointToSegmentDistance(b, c, d),
      pointToSegmentDistance(c, a, b),
      pointToSegmentDistance(d, a, b)
    );
  }

  function analyzeClearance(graph, route, robotSizeCm, tileSizeCm, lineWidthMm = 30) {
    if (!route?.nodeIds?.length || route.nodeIds.length < 2) return null;
    const routeEdges = new Set();
    const routeNodes = new Set(route.nodeIds);
    for (let index = 1; index < route.nodeIds.length; index += 1) {
      routeEdges.add([route.nodeIds[index - 1], route.nodeIds[index]].sort().join('|'));
    }

    let minUnits = Infinity;
    let conflict = null;
    for (let routeIndex = 1; routeIndex < route.nodeIds.length; routeIndex += 1) {
      const routeFromId = route.nodeIds[routeIndex - 1];
      const routeToId = route.nodeIds[routeIndex];
      const routeFrom = graph.nodes.get(routeFromId);
      const routeTo = graph.nodes.get(routeToId);
      graph.edges.forEach((edge) => {
        const edgeKey = [edge.from, edge.to].sort().join('|');
        if (routeEdges.has(edgeKey) || routeNodes.has(edge.from) || routeNodes.has(edge.to)) return;
        const otherFrom = graph.nodes.get(edge.from);
        const otherTo = graph.nodes.get(edge.to);
        const candidate = segmentDistance(routeFrom, routeTo, otherFrom, otherTo);
        if (candidate < minUnits) {
          minUnits = candidate;
          conflict = edge;
        }
      });
    }

    const minClearanceCm = Number.isFinite(minUnits) ? minUnits / 100 * tileSizeCm : Infinity;
    const requiredCm = robotSizeCm / Math.sqrt(2) + lineWidthMm / 20;
    return { safe: minClearanceCm >= requiredCm, minClearanceCm, requiredCm, conflict };
  }

  return { buildGraph, dijkstra, basicRoute, routeFromStart, trimRouteToNode, poseAtDistance, routePoints, portNodeForHeading, analyzeClearance };
});
