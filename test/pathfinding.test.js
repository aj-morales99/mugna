const test = require('node:test');
const assert = require('node:assert/strict');
const { byId } = require('../tiles.js');
const { buildGraph, dijkstra, basicRoute, routeFromStart, trimRouteToNode, poseAtDistance, portNodeForHeading, analyzeClearance } = require('../pathfinding.js');

test('builds one connected graph across adjacent tile seams', () => {
  const graph = buildGraph(['straight-h', 'straight-h', 'straight-h'], 3, byId);
  const route = dijkstra(graph, graph.cellAnchors.get(0), graph.cellAnchors.get(2));
  assert.ok(route);
  assert.equal(Math.round(route.distance), 200);
});

test('opposing half boxes connect around a box centered on their seam', () => {
  const graph = buildGraph(['obstacle-half-right', 'obstacle-half-left'], 2, byId);
  const route = dijkstra(graph, 'p:0:50', 'p:200:50');
  assert.ok(route);
  assert.ok(route.distance > 200);
  assert.ok(graph.nodes.has('p:100:25'));
  assert.ok(graph.nodes.has('p:100:75'));
});

test('half box center line offers a straight route while retaining the outer bend', () => {
  const graph = buildGraph(['u-top-center'], 1, byId);
  const route = dijkstra(graph, 'p:0:50', 'p:100:50');
  assert.equal(route.distance, 100);
  assert.ok([...graph.nodes.values()].some((point) => point.x === 0 && point.y === 0));
  assert.ok([...graph.nodes.values()].some((point) => point.x === 100 && point.y === 0));
});

test('simulation route follows a tile-specific gentle bend depth', () => {
  const graph = buildGraph(['wave-up'], 1, byId, { curveRadiusRatioForCell: () => .2 });
  const anchor = graph.nodes.get(graph.cellAnchors.get(0));
  assert.ok(Math.abs(anchor.y - 30) < 1e-6);
  assert.ok(Math.abs(graph.nodes.get('p:0:50').y - 50) < 1e-6);
});

test('basic route spans an open line from end to end', () => {
  const graph = buildGraph(['straight-h', 'straight-h', 'straight-h'], 3, byId);
  const route = basicRoute(graph, graph.cellAnchors.get(1));
  assert.ok(route);
  assert.equal(Math.round(route.distance), 300);
});

test('simulation starts at the selected tile centerline instead of the edge port', () => {
  const graph = buildGraph(['straight-h', 'straight-h'], 2, byId);
  const startPort = portNodeForHeading(0, 2, 'E', 'entry');
  const route = routeFromStart(graph, startPort);
  const centered = trimRouteToNode(route, graph.cellAnchors.get(0));
  assert.equal(centered.points[0].x, 50);
  assert.equal(centered.points[0].y, 50);
  assert.equal(centered.distance, route.distance - 50);
});

test('shortest path planner chooses the shorter branch through a junction graph', () => {
  const cells = [
    'empty', 'straight-v', 'empty',
    'straight-h', 'cross', 'straight-h',
    'empty', 'straight-v', 'empty'
  ];
  const graph = buildGraph(cells, 3, byId);
  const route = dijkstra(graph, graph.cellAnchors.get(3), graph.cellAnchors.get(5));
  assert.ok(route);
  assert.equal(Math.round(route.distance), 200);
});

test('round corner graph uses sampled points instead of a sharp center kink', () => {
  const graph = buildGraph(['curve-tr'], 1, byId);
  assert.ok(graph.nodes.size > 5);
  const route = basicRoute(graph, graph.cellAnchors.get(0));
  assert.ok(route.distance > 75 && route.distance < 80);
});

test('inward round corner bends toward the tile center with smooth edge tangents', () => {
  const graph = buildGraph(['curve-in-tr'], 1, byId);
  const anchor = graph.nodes.get(graph.cellAnchors.get(0));
  assert.ok(anchor.x < 75);
  assert.ok(anchor.y > 25);
  const route = basicRoute(graph, graph.cellAnchors.get(0));
  assert.ok(route.distance > 75 && route.distance < 80);
});

test('tight curve radius keeps smooth arc plus longer straight approaches', () => {
  const large = buildGraph(['curve-in-tr'], 1, byId, { curveRadiusRatio: .5 });
  const tight = buildGraph(['curve-in-tr'], 1, byId, { curveRadiusRatio: .25 });
  const largeRoute = basicRoute(large, large.cellAnchors.get(0));
  const tightRoute = basicRoute(tight, tight.cellAnchors.get(0));
  assert.ok(tightRoute.distance > largeRoute.distance);
  assert.ok(tightRoute.points.some((point) => Math.abs(point.x - 50) < .001 && Math.abs(point.y - 25) < .001));
});

test('curve radius can vary per tile in one connected graph', () => {
  const graph = buildGraph(['curve-in-tr', 'curve-in-tr'], 2, byId, {
    curveRadiusRatio: .5,
    curveRadiusRatioForCell: (index) => index === 0 ? .2 : .4
  });
  const firstInternal = [...graph.nodes.values()].find((point) => point.id.startsWith('i:0:') && Math.abs(point.x - 50) < .001 && Math.abs(point.y - 30) < .001);
  const secondInternal = [...graph.nodes.values()].find((point) => point.id.startsWith('i:1:') && Math.abs(point.x - 150) < .001 && Math.abs(point.y - 10) < .001);
  assert.ok(firstInternal, 'first tile should use its 20% radius');
  assert.ok(secondInternal, 'second tile should use its 40% radius');
});

test('double curve tile preserves two separate opposite routes', () => {
  const graph = buildGraph(['double-curve-tr-bl'], 1, byId);
  assert.ok(dijkstra(graph, 'p:50:0', 'p:100:50'));
  assert.ok(dijkstra(graph, 'p:50:100', 'p:0:50'));
  assert.equal(dijkstra(graph, 'p:50:0', 'p:50:100'), null);
});

test('double diagonal and right-angle tiles preserve separate opposite routes', () => {
  ['double-diagonal-tr-bl', 'double-angle-tr-bl'].forEach((tileId) => {
    const graph = buildGraph([tileId], 1, byId);
    assert.ok(dijkstra(graph, 'p:50:0', 'p:100:50'));
    assert.ok(dijkstra(graph, 'p:50:100', 'p:0:50'));
    assert.equal(dijkstra(graph, 'p:50:0', 'p:50:100'), null);
  });
});

test('V tiles route through the requested side point', () => {
  const graph = buildGraph(['v-bottom'], 1, byId);
  const route = dijkstra(graph, 'p:0:50', 'p:100:50');
  assert.ok(route);
  assert.ok(route.points.some((point) => point.x === 50 && point.y === 100));
});

test('heading resolves to a specific entry or exit port', () => {
  assert.equal(portNodeForHeading(0, 1, 'E', 'entry'), 'p:0:50');
  assert.equal(portNodeForHeading(0, 1, 'E', 'exit'), 'p:100:50');
  assert.equal(portNodeForHeading(3, 2, 'NW', 'entry'), 'p:200:200');
});

test('directed basic route begins at the requested start port', () => {
  const graph = buildGraph(['straight-h', 'straight-h', 'straight-h'], 3, byId);
  const route = routeFromStart(graph, 'p:0:50');
  assert.ok(route);
  assert.equal(route.nodeIds[0], 'p:0:50');
  assert.equal(Math.round(route.distance), 300);
});

test('clearance check detects an unrelated nearby parallel line', () => {
  const graph = buildGraph([
    'straight-h', 'straight-h',
    'straight-h', 'straight-h'
  ], 2, byId);
  const route = routeFromStart(graph, 'p:0:50');
  const result = analyzeClearance(graph, route, 20, 20, 30);
  assert.ok(result);
  assert.equal(result.safe, true);
  assert.equal(Math.round(result.minClearanceCm), 20);
});

test('pose interpolation returns position and heading', () => {
  const pose = poseAtDistance([{ x: 0, y: 0 }, { x: 100, y: 0 }], 25);
  assert.deepEqual(pose, { x: 25, y: 0, angle: 0 });
});
