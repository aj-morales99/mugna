import './tiles.js';
import './layout.js';
import './obstacles.js';
import './obstacle-tiles.js';
import './pathfinding.js';
import './robot-sim.js';
import * as opentype from 'opentype.js';
import { browserFiles } from './web-files.js';

window.opentype = opentype;
window.lineTraceFiles = browserFiles;
document.documentElement.classList.add('web-app');
document.querySelector('#art-export-pdf-button')?.setAttribute('hidden', '');
const fontNote = document.querySelector('#layer-font-fields .field-note');
if (fontNote) fontNote.textContent = 'Web exports use fonts available in this browser. Check text appearance before printing or convert lettering to outlines in your design app.';
const printHeading = document.querySelector('#art-heading');
if (printHeading) printHeading.textContent = 'Export your print-sized map';

import('./renderer.js');
