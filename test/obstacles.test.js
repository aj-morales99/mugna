const test = require('node:test');
const assert = require('node:assert/strict');
const { snapCenter } = require('../obstacles.js');

test('obstacle centers snap to the measured print grid', () => {
  assert.deepEqual(snapCenter(42, 18, 5, 15, 200, 100), { xCm: 40, yCm: 20 });
});

test('a footprint stays inside the print edge while remaining on grid', () => {
  assert.deepEqual(snapCenter(0, 200, 5, 15, 100, 80), { xCm: 10, yCm: 70 });
  assert.equal(snapCenter(20, 20, 5, 30, 20, 20), null);
});
