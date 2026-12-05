const test = require('node:test');
const assert = require('node:assert/strict');
const { flattenTrackStrokes, illustratorSvg, printDimensions, printPdf } = require('../print-export.js');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="0 0 100 100">
<rect width="100%" height="100%" fill="#008000" />
<g fill="none" stroke="white" stroke-width="10"><path d="M 0 50 H 100" transform="translate(0 0) scale(2)" /></g>
<g fill="none" stroke="black" stroke-width="1"><path d="M 0 50 H 100" transform="translate(0 0) scale(2)" /></g>
</svg>`;

test('flattens tile transforms and writes actual print stroke widths', () => {
  const flattened = flattenTrackStrokes(svg);
  assert.match(flattened, /stroke="white" stroke-width="20"/);
  assert.match(flattened, /stroke="black" stroke-width="2"/);
  assert.match(flattened, /d="M0 100H200"/);
  assert.doesNotMatch(flattened, /transform="translate/);
  assert.deepEqual(printDimensions(flattened), { widthMm: 100, heightMm: 100 });
});

test('Illustrator SVG uses matching point units for page, paths and strokes', () => {
  const prepared = illustratorSvg(svg);
  assert.match(prepared, /width="283\.46457pt"/);
  assert.match(prepared, /stroke="white" stroke-width="56\.69291"/);
  assert.match(prepared, /d="M0 283\.46457H566\.92913"/);
  assert.doesNotMatch(prepared, /transform="translate/);
});

test('Illustrator export scales broken-line dash lengths with the page', () => {
  const dashed = svg.replace('</svg>', '<g class="broken-track-line" stroke-dasharray="10 10" stroke-dashoffset="5" /></svg>');
  assert.match(illustratorSvg(dashed), /stroke-dasharray="28\.34646 28\.34646"/);
  assert.match(illustratorSvg(dashed), /stroke-dashoffset="14\.17323"/);
});

test('broken trace keeps its physical stroke and dash lengths after flattening', () => {
  const dashed = svg.replace('</svg>', '<g class="broken-track-line" fill="none" stroke="black" stroke-width="1" stroke-dasharray="30 20" stroke-dashoffset="15"><path d="M 0 50 H 100" transform="translate(0 0) scale(2)" /></g></svg>');
  const prepared = flattenTrackStrokes(dashed);
  assert.match(prepared, /class="broken-track-line"[^>]*stroke-width="2" stroke-dasharray="60 40" stroke-dashoffset="30"/);
});

test('PDF retains a physical one-page size', async () => {
  const pdf = await printPdf(svg);
  assert.match(pdf.subarray(0, 8).toString(), /^%PDF-/);
  const page = pdf.toString('latin1').match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  assert.ok(page);
  assert.ok(Math.abs(Number(page[1]) - 100 * 72 / 25.4) < .01);
  assert.ok(Math.abs(Number(page[2]) - 100 * 72 / 25.4) < .01);
});
