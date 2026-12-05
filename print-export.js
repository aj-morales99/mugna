const PDFDocument = require('pdfkit');
const SVGtoPDF = require('svg-to-pdfkit');
const svgpath = require('svgpath');
const { DOMParser, XMLSerializer } = require('@xmldom/xmldom');

function flattenTrackStrokes(svg) {
  let tileScale = null;
  const flattened = svg.replace(/<path d="([^"]+)" transform="translate\(([^)]+)\) scale\(([^)]+)\)" \/>/g, (_match, path, translate, scaleText) => {
    const [x, y] = translate.trim().split(/\s+/).map(Number);
    const scale = Number(scaleText);
    if (![x, y, scale].every(Number.isFinite) || scale <= 0) throw new Error('Invalid tile transform in SVG export.');
    if (tileScale !== null && Math.abs(tileScale - scale) > 1e-9) throw new Error('Mixed tile scales in SVG export.');
    tileScale = scale;
    return `<path d="${svgpath(path).scale(scale).translate(x, y).round(5).toString()}" />`;
  });
  if (tileScale === null) return flattened;
  let strokeGroups = 0;
  const result = flattened.replace(/(<g fill="none" stroke="(?:white|black)" stroke-width=")([\d.eE+-]+)(")/g, (_match, before, width, after) => {
    strokeGroups += 1;
    const millimetres = Number(width) * tileScale;
    return `${before}${Number(millimetres.toFixed(5))}${after}`;
  });
  if (strokeGroups !== 2) throw new Error('Could not prepare the track strokes for print export.');
  return result.replace(/(<g class="broken-track-line"[^>]*stroke-width=")([\d.eE+-]+)(" stroke-dasharray=")([\d.eE+ -]+)(" stroke-dashoffset=")([\d.eE+-]+)(")/g, (_match, before, width, middle, dash, offsetLabel, offset, after) => {
    const physical = (value) => Number((Number(value) * tileScale).toFixed(5));
    return `${before}${physical(width)}${middle}${dash.trim().split(/\s+/).map(physical).join(' ')}${offsetLabel}${physical(offset)}${after}`;
  });
}

function illustratorSvg(svg) {
  const { widthMm, heightMm } = printDimensions(svg);
  const factor = 72 / 25.4;
  const round = (value) => Number((value * factor).toFixed(5));
  const document = new DOMParser().parseFromString(flattenTrackStrokes(svg), 'image/svg+xml');
  const root = document.documentElement;
    const geometric = ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'stroke-width', 'stroke-dashoffset', 'font-size', 'dx', 'dy'];
  const visit = (element) => {
    if (element.nodeType !== 1) return;
    geometric.forEach((name) => {
      const value = element.getAttribute(name);
      if (value !== null && /^[-+]?\d*\.?\d+(?:e[-+]?\d+)?$/i.test(value)) element.setAttribute(name, String(round(Number(value))));
    });
    const dashArray = element.getAttribute('stroke-dasharray');
    if (dashArray && /^\s*[\d.eE+\- ,]+\s*$/.test(dashArray)) element.setAttribute('stroke-dasharray', dashArray.trim().split(/[\s,]+/).map((value) => round(Number(value))).join(' '));
    const path = element.getAttribute('d');
    if (path !== null) element.setAttribute('d', svgpath(path).scale(factor).round(5).toString());
    const transform = element.getAttribute('transform');
    if (transform) element.setAttribute('transform', transform
      .replace(/translate\(([-\d.eE+]+)[ ,]+([-\d.eE+]+)\)/g, (_match, x, y) => `translate(${round(Number(x))} ${round(Number(y))})`)
      .replace(/rotate\(([-\d.eE+]+)[ ,]+([-\d.eE+]+)[ ,]+([-\d.eE+]+)\)/g, (_match, angle, x, y) => `rotate(${angle} ${round(Number(x))} ${round(Number(y))})`));
    for (let child = element.firstChild; child; child = child.nextSibling) visit(child);
  };
  for (let child = root.firstChild; child; child = child.nextSibling) visit(child);
  root.setAttribute('width', `${round(widthMm)}pt`);
  root.setAttribute('height', `${round(heightMm)}pt`);
  root.setAttribute('viewBox', `0 0 ${round(widthMm)} ${round(heightMm)}`);
  return new XMLSerializer().serializeToString(document);
}

function printDimensions(svg) {
  const root = svg.match(/<svg\b[^>]*\bwidth="([\d.]+)mm"[^>]*\bheight="([\d.]+)mm"/);
  if (!root) throw new Error('Print SVG has no physical page size.');
  const widthMm = Number(root[1]), heightMm = Number(root[2]);
  if (![widthMm, heightMm].every((value) => Number.isFinite(value) && value > 0)) throw new Error('Invalid print page size.');
  return { widthMm, heightMm };
}

function printPdf(svg) {
  const { widthMm, heightMm } = printDimensions(svg);
  const widthPt = widthMm * 72 / 25.4, heightPt = heightMm * 72 / 25.4;
  if (widthPt > 14400 || heightPt > 14400) throw new Error('This print surface exceeds the PDF page limit. Use SVG or reduce the print size.');
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({ size: [widthPt, heightPt], margin: 0, compress: true });
    const chunks = [];
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('error', reject);
    document.on('end', () => resolve(Buffer.concat(chunks)));
    try {
      SVGtoPDF(document, flattenTrackStrokes(svg), 0, 0, { width: widthPt, height: heightPt });
      document.end();
    } catch (error) { document.destroy(); reject(error); }
  });
}

module.exports = { flattenTrackStrokes, illustratorSvg, printDimensions, printPdf };
