((root, factory) => {
  const library = factory();
  if (typeof module === 'object' && module.exports) module.exports = library;
  root.LineObstacleTiles = library;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  function shapes(cells, columns, tileCm, boxCm, capCm) {
    const result = [];
    const visited = new Set();
    const rows = Math.ceil(cells.length / columns);
    for (let index = 0; index < cells.length; index += 1) {
      const kind = cells[index];
      if (!kind || visited.has(index)) continue;
      const col = index % columns, row = Math.floor(index / columns);
      if (kind === 'box') {
        let count = 1, horizontal = col + 1 < columns && cells[index + 1] === 'box';
        if (horizontal) while (col + count < columns && cells[index + count] === 'box' && !visited.has(index + count)) count += 1;
        else while (row + count < rows && cells[index + count * columns] === 'box' && !visited.has(index + count * columns)) count += 1;
        for (let n = 0; n < count; n += 1) visited.add(index + (horizontal ? n : n * columns));
        const x = col * tileCm, y = row * tileCm;
        const width = (horizontal ? (count - 1) * tileCm : 0) + boxCm;
        const height = (horizontal ? 0 : (count - 1) * tileCm) + boxCm;
        const centerX = x + (horizontal ? count * tileCm : tileCm) / 2;
        const centerY = y + (horizontal ? tileCm : count * tileCm) / 2;
        result.push({ kind, x: centerX - width / 2, y: centerY - height / 2, width, height,
          paths: [`M ${x} ${centerY} H ${x + (horizontal ? count : 1) * tileCm}`, `M ${centerX} ${y} V ${y + (horizontal ? 1 : count) * tileCm}`] });
      } else if (kind === 'cap-h' || kind === 'cap-v') {
        visited.add(index);
        const x = col * tileCm, y = row * tileCm, half = capCm / 2;
        result.push({ kind, paths: kind === 'cap-h'
          ? [`M ${x} ${y + tileCm / 2} H ${x + tileCm}`, `M ${x} ${y + tileCm / 2 - half} V ${y + tileCm / 2 + half}`, `M ${x + tileCm} ${y + tileCm / 2 - half} V ${y + tileCm / 2 + half}`]
          : [`M ${x + tileCm / 2} ${y} V ${y + tileCm}`, `M ${x + tileCm / 2 - half} ${y} H ${x + tileCm / 2 + half}`, `M ${x + tileCm / 2 - half} ${y + tileCm} H ${x + tileCm / 2 + half}`] });
      }
    }
    return result;
  }
  function trackShapes(cells, columns, tileCm, boxCm, capCm, sizeForIndex = () => null) {
    const result = [], visited = new Set(), rows = Math.ceil(cells.length / columns);
    for (let index = 0; index < cells.length; index += 1) {
      const kind = cells[index];
      if (!kind || visited.has(index)) continue;
      const col = index % columns, row = Math.floor(index / columns);
      const x = col * tileCm, y = row * tileCm;
      if (kind === 'box-h' || kind === 'box-v') {
        const size = sizeForIndex(index) ?? boxCm;
        const horizontal = kind === 'box-h';
        let count = 1;
        while (horizontal ? col + count < columns : row + count < rows) {
          const next = index + (horizontal ? count : count * columns);
          if (cells[next] !== kind || (sizeForIndex(next) ?? boxCm) !== size) break;
          count += 1;
        }
        for (let n = 0; n < count; n += 1) visited.add(index + (horizontal ? n : n * columns));
        const width = horizontal ? (count - 1) * tileCm + size : size;
        const height = horizontal ? size : (count - 1) * tileCm + size;
        const centerX = x + (horizontal ? count * tileCm : tileCm) / 2;
        const centerY = y + (horizontal ? tileCm : count * tileCm) / 2;
        const boxX = centerX - width / 2, boxY = centerY - height / 2;
        const paths = (horizontal
          ? [`M ${x} ${centerY} H ${boxX}`, `M ${boxX + width} ${centerY} H ${x + count * tileCm}`]
          : [`M ${centerX} ${y} V ${boxY}`, `M ${centerX} ${boxY + height} V ${y + count * tileCm}`])
          .filter(() => size < tileCm - 1e-9);
        result.push({ kind: 'box', x: boxX, y: boxY, width, height, paths });
      } else if (['cap-left', 'cap-right', 'cap-top', 'cap-bottom'].includes(kind)) {
        const half = (sizeForIndex(index) ?? capCm) / 2, centerX = x + tileCm / 2, centerY = y + tileCm / 2;
        const main = kind === 'cap-left' || kind === 'cap-right' ? `M ${x} ${centerY} H ${x + tileCm}` : `M ${centerX} ${y} V ${y + tileCm}`;
        const cap = kind === 'cap-left' ? `M ${x} ${centerY - half} V ${centerY + half}`
          : kind === 'cap-right' ? `M ${x + tileCm} ${centerY - half} V ${centerY + half}`
          : kind === 'cap-top' ? `M ${centerX - half} ${y} H ${centerX + half}`
          : `M ${centerX - half} ${y + tileCm} H ${centerX + half}`;
        result.push({ kind, paths: [main, cap] });
      } else if (['half-right', 'half-left', 'half-top', 'half-bottom'].includes(kind)) {
        const half = (sizeForIndex(index) ?? boxCm) / 2;
        const cx = x + tileCm / 2, cy = y + tileCm / 2;
        const top = cy - (sizeForIndex(index) ?? boxCm) / 2, bottom = cy + (sizeForIndex(index) ?? boxCm) / 2;
        const left = cx - (sizeForIndex(index) ?? boxCm) / 2, right = cx + (sizeForIndex(index) ?? boxCm) / 2;
        const paths = kind === 'half-right' ? [`M ${x} ${cy} H ${x + tileCm - half}`, `M ${x + tileCm - half} ${top} H ${x + tileCm}`, `M ${x + tileCm - half} ${top} V ${bottom}`, `M ${x + tileCm - half} ${bottom} H ${x + tileCm}`]
          : kind === 'half-left' ? [`M ${x + half} ${cy} H ${x + tileCm}`, `M ${x} ${top} H ${x + half}`, `M ${x + half} ${top} V ${bottom}`, `M ${x} ${bottom} H ${x + half}`]
          : kind === 'half-bottom' ? [`M ${cx} ${y} V ${y + tileCm - half}`, `M ${left} ${y + tileCm - half} V ${y + tileCm}`, `M ${left} ${y + tileCm - half} H ${right}`, `M ${right} ${y + tileCm - half} V ${y + tileCm}`]
          : [`M ${cx} ${y + half} V ${y + tileCm}`, `M ${left} ${y} V ${y + half}`, `M ${left} ${y + half} H ${right}`, `M ${right} ${y} V ${y + half}`];
        result.push({ kind, paths });
      }
    }
    return result;
  }
  return { shapes, trackShapes };
});
