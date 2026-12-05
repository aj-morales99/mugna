const test = require('node:test');
const assert = require('node:assert/strict');
const { shapes, trackShapes } = require('../obstacle-tiles.js');

test('adjacent box tiles become one measured rectangle', () => {
  const result = shapes(['box', 'box', null, null], 2, 25, 12.5, 25 / 3);
  assert.equal(result.length, 1);
  assert.deepEqual([result[0].x, result[0].y, result[0].width, result[0].height], [6.25, 6.25, 37.5, 12.5]);
});

test('end caps span one third of a tile edge', () => {
  const result = shapes(['cap-h'], 1, 25, 12.5, 25 / 3);
  assert.equal(result[0].paths.length, 3);
  assert.match(result[0].paths[1], /8\.333333/);
});

test('joined horizontal boxes have only left and right connectors', () => {
  const result = trackShapes(['box-h', 'box-h'], 2, 25, 12.5, 25 / 3);
  assert.equal(result.length, 1);
  assert.deepEqual([result[0].x, result[0].y, result[0].width, result[0].height], [6.25, 6.25, 37.5, 12.5]);
  assert.equal(result[0].paths.length, 2);
  assert.equal(trackShapes(['box-h'], 1, 25, 25, 25 / 3)[0].paths.length, 0);
});

test('each T has exactly one cap on its named edge', () => {
  const left = trackShapes(['cap-left'], 1, 25, 12.5, 25 / 3)[0];
  const right = trackShapes(['cap-right'], 1, 25, 12.5, 25 / 3)[0];
  assert.equal(left.paths.length, 2);
  assert.match(left.paths[1], /^M 0 /);
  assert.match(right.paths[1], /^M 25 /);
});

test('boxes with different per-tile sizes remain separately editable', () => {
  const result = trackShapes(['box-h', 'box-h'], 2, 25, 12.5, 25 / 3, (index) => index === 0 ? 25 : 10);
  assert.equal(result.length, 2);
  assert.deepEqual(result.map((shape) => shape.width), [25, 10]);
});

test('opposing half boxes meet across a tile seam without a center edge', () => {
  const [right, left] = trackShapes(['half-right', 'half-left'], 2, 25, 12.5, 25 / 3);
  assert.match(right.paths[1], /H 25$/);
  assert.match(left.paths[1], /^M 25 /);
  assert.equal(right.paths.length, 4);
  assert.equal(left.paths.length, 4);
});
