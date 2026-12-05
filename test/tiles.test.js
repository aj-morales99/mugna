const test = require('node:test');
const assert = require('node:assert/strict');
const { tiles, byId, connectionMap, openPorts, portKey, smartTileForPorts, pathForTile } = require('../tiles.js');

test('tile catalog contains the original and expanded path tiles', () => {
  assert.equal(tiles.length, 78);
  [
    'smart', 'empty', 'straight-h', 'straight-v', 'start-marker-h', 'start-marker-v', 'diagonal-rise', 'diagonal-fall',
    'elbow-tr', 'elbow-br', 'elbow-bl', 'elbow-tl',
    'curve-in-br', 'curve-in-bl', 'curve-in-tl', 'curve-in-tr',
    'curve-br', 'curve-bl', 'curve-tl', 'curve-tr',
    'turn-bl', 'turn-br', 'turn-tl', 'turn-tr',
    'wave-up', 'wave-down', 'wave-left', 'wave-right', 'zigzag-h', 'zigzag-v',
    'double-curve-tr-bl', 'double-curve-br-tl',
    'double-angle-tr-bl', 'double-angle-br-tl', 'double-diagonal-tr-bl', 'double-diagonal-br-tl',
    'v-bottom', 'v-top', 'v-left', 'v-right',
    't-top', 't-right', 't-bottom', 't-left', 'cross', 'diagonal-cross', 'eight-way'
  ].forEach((id) => assert.ok(byId[id], `missing ${id}`));
  assert.equal(tiles.filter((tile) => !tile.hidden).length, 71);
  assert.equal(byId['diagonal-rise'].hidden, undefined);
  assert.equal(byId['diagonal-fall'].hidden, undefined);
});

test('smooth waves keep straight-tile ports and old diagonals remain loadable', () => {
  assert.deepEqual(byId['wave-up'].ports, byId['straight-h'].ports);
  assert.deepEqual(byId['wave-left'].ports, byId['straight-v'].ports);
  assert.match(byId['wave-up'].path, / C /);
  assert.equal(byId['turn-tr'].hidden, undefined);
  const map = connectionMap(['straight-h', 'wave-up', 'straight-h'], 3);
  assert.equal(map.get('100:50').length, 2);
  assert.equal(map.get('200:50').length, 2);
});

test('gentle bend depth changes its path while preserving connected ports', () => {
  assert.match(pathForTile('wave-up', .2), /50 30/);
  assert.match(pathForTile('wave-up', .5), /50 0/);
  assert.match(pathForTile('wave-up'), /50 35/);
  assert.deepEqual(byId['wave-up'].ports, [[0, 50], [100, 50]]);
});

test('obstacle path tiles are real track tiles with adjustable geometry', () => {
  assert.deepEqual(byId['obstacle-box-h'].ports, [[0, 50], [100, 50]]);
  assert.deepEqual(byId['obstacle-box-v'].ports, [[50, 0], [50, 100]]);
  assert.equal(pathForTile('obstacle-box-h', 1), 'M 0 0 H 100 V 100 H 0 Z');
  assert.match(pathForTile('obstacle-cap-left', 1 / 3), /M 0 33\.333/);
  assert.equal(byId['obstacle-cap-left'].ports.length, 1);
});

test('outward curves stay load-compatible but are hidden from the picker', () => {
  ['curve-tr', 'curve-br', 'curve-bl', 'curve-tl'].forEach((id) => assert.equal(byId[id].hidden, true));
});

test('adjustable inward curve radius adds straight approaches for a tight turn', () => {
  const tight = pathForTile('curve-in-tr', .25);
  const large = pathForTile('curve-in-tr', .5);
  assert.match(tight, /V 25/);
  assert.match(tight, /A 25 25/);
  assert.match(large, /A 50 50/);
});

test('adjacent horizontal lines share one exact port', () => {
  const cells = ['straight-h', 'straight-h'];
  const map = connectionMap(cells, 2);
  assert.equal(map.get('100:50').length, 2);
  assert.deepEqual(openPorts(cells, 2).map((entry) => entry.key).sort(), ['0:50', '200:50']);
});

test('broken straight lines retain the usual tile ports', () => {
  assert.deepEqual(byId['broken-h'].ports, byId['straight-h'].ports);
  assert.deepEqual(byId['broken-v'].ports, byId['straight-v'].ports);
  assert.equal(byId['broken-h'].dashed, true);
  assert.deepEqual(byId['broken-half-right'].ports, byId['straight-h'].ports);
  assert.deepEqual(byId['broken-half-top'].ports, byId['straight-v'].ports);
});

test('double-corner tiles meet at the same midpoint port', () => {
  const map = connectionMap(['u-bottom', 'u-top'], 2);
  assert.equal(map.get('100:50').length, 2);
  assert.equal(openPorts(['u-bottom', 'u-top'], 2).length, 2);
  assert.equal(pathForTile('u-bottom'), 'M 0 50 V 100 H 100 V 50');
  assert.deepEqual(byId['u-bottom'].routePoints[1], [0, 100]);
});

test('half boxes with center lines keep the same seam ports and add a direct trace', () => {
  for (const side of ['bottom', 'top', 'left', 'right']) {
    const original = byId[`u-${side}`];
    const withLine = byId[`u-${side}-center`];
    assert.deepEqual(withLine.ports, original.ports);
    assert.equal(withLine.routeTileIds[0], original.id);
    assert.equal(withLine.routeTileIds[1], ['top', 'bottom'].includes(side) ? 'straight-h' : 'straight-v');
    assert.match(pathForTile(withLine), / M (?:0 50 H 100|50 0 V 100)$/);
  }
});

test('broken-center half boxes retain solid outer paths and a separate center trace', () => {
  for (const side of ['bottom', 'top', 'left', 'right']) {
    const tile = byId[`u-${side}-broken`];
    assert.equal(tile.brokenCenter, true);
    assert.deepEqual(tile.ports, byId[`u-${side}`].ports);
    assert.equal(tile.routeTileIds[0], `u-${side}`);
    assert.equal(tile.routeTileIds[1], ['top', 'bottom'].includes(side) ? 'straight-h' : 'straight-v');
    assert.equal(pathForTile(tile), pathForTile(`u-${side}-center`));
  }
});

test('corner-to-corner diagonal tiles connect exactly', () => {
  const cells = [
    'diagonal-fall', 'empty',
    'empty', 'diagonal-fall'
  ];
  const map = connectionMap(cells, 2);
  assert.equal(map.get('100:100').length, 2);
  assert.equal(openPorts(cells, 2).length, 2);
});

test('half-cell curve and diagonal-turn tiles expose matching named coordinates', () => {
  assert.deepEqual(byId['curve-br'].ports, byId['turn-br'].ports);
  assert.deepEqual(byId['curve-tl'].ports, byId['turn-tl'].ports);
});

test('port keys use the tile position and local 0/50/100 coordinates', () => {
  assert.equal(portKey(3, 4, [0, 50]), '300:450');
  assert.equal(portKey(3, 4, [100, 0]), '400:400');
});

test('smart connector honors the preferred 90-degree corner style', () => {
  const ports = [[50, 0], [100, 50]];
  assert.equal(smartTileForPorts(ports, 'inward'), 'curve-in-tr');
  assert.equal(smartTileForPorts(ports, 'outward'), 'elbow-tr');
  assert.equal(smartTileForPorts(ports, 'round'), 'curve-in-tr');
  assert.equal(smartTileForPorts(ports, 'square'), 'elbow-tr');
  assert.equal(smartTileForPorts(ports, 'chamfer'), 'turn-tr');
});

test('smart connector extends a single touching port and creates junctions', () => {
  assert.equal(smartTileForPorts([[0, 50]], 'round'), 'straight-h');
  assert.equal(smartTileForPorts([[0, 50], [100, 50], [50, 0]], 'round'), 't-top');
  assert.equal(smartTileForPorts([[0, 50], [100, 50], [50, 0], [50, 100]], 'round'), 'cross');
});
