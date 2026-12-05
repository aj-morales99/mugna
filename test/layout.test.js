const test = require('node:test');
const assert = require('node:assert/strict');
const { occupiedFrame, exportArea, borderRect } = require('../layout.js');

test('compact framing trims fully empty edge tiles', () => {
  const cells = Array(12 * 6).fill('empty');
  cells[1 * 12 + 2] = 'straight-h';
  cells[4 * 12 + 9] = 'straight-h';
  assert.deepEqual(occupiedFrame(cells, 12, 6, 30, 'compact'), {
    minX: 60, minY: 30, maxX: 300, maxY: 150, width: 240, height: 120, trimmed: true
  });
});

test('full-grid framing keeps every configured tile', () => {
  const cells = Array(12 * 6).fill('empty');
  cells[14] = 'curve-in-tr';
  assert.deepEqual(occupiedFrame(cells, 12, 6, 30, 'grid'), {
    minX: 0, minY: 0, maxX: 360, maxY: 180, width: 360, height: 180, trimmed: false
  });
});

test('an empty compact map keeps the full grid available', () => {
  const cells = Array(8).fill('empty');
  assert.deepEqual(occupiedFrame(cells, 4, 2, 20, 'compact'), {
    minX: 0, minY: 0, maxX: 80, maxY: 40, width: 80, height: 40, trimmed: false
  });
});

test('print surface centers and crops an oversized board without changing tile size', () => {
  const tarp = exportArea(8, 4, 25, 243.84, 121.92);
  assert.equal(tarp.widthCm, 243.84);
  assert.equal(tarp.heightCm, 121.92);
  assert.ok(Math.abs(tarp.boardXCm - 21.92) < 1e-9);
  assert.ok(Math.abs(tarp.boardYCm - 10.96) < 1e-9);
  const cropped = exportArea(11, 11, 25, 243.84, 243.84);
  assert.equal(cropped.widthCm, 243.84);
  assert.equal(cropped.heightCm, 243.84);
  assert.ok(Math.abs(cropped.boardXCm + 15.58) < 1e-9);
  assert.ok(Math.abs(cropped.boardYCm + 15.58) < 1e-9);
});

test('border stays inside the exact print area', () => {
  assert.deepEqual(borderRect(200, 100, 3, .5), { xCm: 3.25, yCm: 3.25, widthCm: 193.5, heightCm: 93.5 });
  assert.throws(() => borderRect(20, 10, 4, 2), /leave space/);
});
