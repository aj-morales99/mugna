((root, factory) => {
  const library = factory();
  if (typeof module === 'object' && module.exports) module.exports = library;
  root.LineObstacles = library;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  function snapCenter(xCm, yCm, stepCm, sizeCm, widthCm, heightCm) {
    if (![xCm, yCm, stepCm, sizeCm, widthCm, heightCm].every(Number.isFinite) || stepCm <= 0 || sizeCm <= 0) return null;
    const minX = Math.ceil(sizeCm / 2 / stepCm);
    const maxX = Math.floor((widthCm - sizeCm / 2) / stepCm);
    const minY = Math.ceil(sizeCm / 2 / stepCm);
    const maxY = Math.floor((heightCm - sizeCm / 2) / stepCm);
    if (minX > maxX || minY > maxY) return null;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.round(value)));
    return {
      xCm: Number((clamp(xCm / stepCm, minX, maxX) * stepCm).toFixed(3)),
      yCm: Number((clamp(yCm / stepCm, minY, maxY) * stepCm).toFixed(3))
    };
  }
  return { snapCenter };
});
