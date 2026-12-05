(function exposeLayoutLibrary(root, factory) {
  const library = factory();
  if (typeof module === 'object' && module.exports) module.exports = library;
  if (root) root.LineLayout = library;
})(typeof window !== 'undefined' ? window : globalThis, function createLayoutLibrary() {
  function occupiedFrame(cells, columns, rows, tileSizeCm, mode = 'compact') {
    const full = { minX: 0, minY: 0, maxX: columns * tileSizeCm, maxY: rows * tileSizeCm };
    if (mode === 'grid') return { ...full, width: full.maxX, height: full.maxY, trimmed: false };

    const occupied = [];
    cells.forEach((tileId, index) => {
      if (tileId && tileId !== 'empty') occupied.push({ column: index % columns, row: Math.floor(index / columns) });
    });
    if (!occupied.length) return { ...full, width: full.maxX, height: full.maxY, trimmed: false };

    const minColumn = Math.min(...occupied.map((cell) => cell.column));
    const maxColumn = Math.max(...occupied.map((cell) => cell.column));
    const minRow = Math.min(...occupied.map((cell) => cell.row));
    const maxRow = Math.max(...occupied.map((cell) => cell.row));
    const frame = {
      minX: minColumn * tileSizeCm,
      minY: minRow * tileSizeCm,
      maxX: (maxColumn + 1) * tileSizeCm,
      maxY: (maxRow + 1) * tileSizeCm
    };
    return { ...frame, width: frame.maxX - frame.minX, height: frame.maxY - frame.minY, trimmed: true };
  }

  function exportArea(columns, rows, tileSizeCm, tarpWidthCm, tarpHeightCm) {
    const boardWidthCm = columns * tileSizeCm;
    const boardHeightCm = rows * tileSizeCm;
    return { widthCm: tarpWidthCm, heightCm: tarpHeightCm, boardXCm: (tarpWidthCm - boardWidthCm) / 2, boardYCm: (tarpHeightCm - boardHeightCm) / 2 };
  }

  function borderRect(areaWidthCm, areaHeightCm, offsetCm, widthCm) {
    if (offsetCm < 0 || widthCm <= 0 || 2 * (offsetCm + widthCm) >= Math.min(areaWidthCm, areaHeightCm)) throw new Error('Border offset and width must leave space inside the print area.');
    return { xCm: offsetCm + widthCm / 2, yCm: offsetCm + widthCm / 2,
      widthCm: areaWidthCm - 2 * offsetCm - widthCm, heightCm: areaHeightCm - 2 * offsetCm - widthCm };
  }

  return { occupiedFrame, exportArea, borderRect };
});
