const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { flattenTrackStrokes, illustratorSvg, printPdf } = require('./print-export.js');
const createWindow = () => {
  const window = new BrowserWindow({
    width: 1500,
    height: 940,
    minWidth: 980,
    minHeight: 680,
    title: 'Mugna — Line Tracing Map Builder',
    icon: path.join(__dirname, 'assets', 'line-trace-app.ico'),
    backgroundColor: '#111827',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Keep Chromium's page zoom fixed; the map has its own explicit zoom controls.
  window.webContents.setZoomMode('disabled');
  window.loadFile(path.join(__dirname, 'index.html'));
};

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('com.twentyninerobotics.line-trace-grid-builder');
  ipcMain.handle('system:print-fonts', async () => {
    const systemFonts = path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts');
    const userFonts = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts');
    const files = {
      Arial: path.join(systemFonts, 'arial.ttf'),
      ArialBold: path.join(systemFonts, 'arialbd.ttf'),
      Roboto: path.join(userFonts, 'Roboto-VariableFont_wdth,wght.ttf'),
      RobotoBold: path.join(userFonts, 'Roboto-Bold.ttf'),
      UniSans: path.join(userFonts, 'uni-sans.heavy-caps.otf')
    };
    return Object.fromEntries(await Promise.all(Object.entries(files).map(async ([name, file]) => {
      try { return [name, (await fs.readFile(file)).toString('base64')]; }
      catch { return [name, null]; }
    })));
  });
  ipcMain.handle('project:save', async (_event, payload) => {
    const result = await dialog.showSaveDialog({
      title: 'Save line trace project',
      defaultPath: 'line-trace-map.ltg.json',
      filters: [{ name: 'Line Trace Grid project', extensions: ['json'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    await fs.writeFile(result.filePath, payload, 'utf8');
    return { canceled: false, path: result.filePath };
  });

  ipcMain.handle('project:load', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Open line trace project',
      properties: ['openFile'],
      filters: [{ name: 'Line Trace Grid project', extensions: ['json'] }]
    });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    const data = await fs.readFile(result.filePaths[0], 'utf8');
    return { canceled: false, path: result.filePaths[0], data };
  });

  ipcMain.handle('project:export-svg', async (_event, payload) => {
    const svg = typeof payload === 'string' ? payload : payload.svg;
    const filename = typeof payload === 'string' ? 'line-trace-map.svg' : ['line-trace-track.svg', 'line-trace-canva.svg', 'line-trace-obstacle-guide.svg'].includes(payload.filename) ? payload.filename : 'line-trace-map.svg';
    const result = await dialog.showSaveDialog({
      title: 'Export print-ready SVG',
      defaultPath: filename,
      filters: [{ name: 'Scalable Vector Graphic', extensions: ['svg'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    await fs.writeFile(result.filePath, /<svg\b[^>]*\bwidth="[\d.]+mm"/.test(svg) ? illustratorSvg(svg) : flattenTrackStrokes(svg), 'utf8');
    return { canceled: false, path: result.filePath };
  });

  ipcMain.handle('project:export-pdf', async (_event, svg) => {
    const result = await dialog.showSaveDialog({
      title: 'Export print PDF for Photoshop',
      defaultPath: 'line-trace-map-photoshop.pdf',
      filters: [{ name: 'Portable Document Format', extensions: ['pdf'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    await fs.writeFile(result.filePath, await printPdf(svg));
    return { canceled: false, path: result.filePath };
  });

  ipcMain.handle('project:export-png', async (_event, payload) => {
    const result = await dialog.showSaveDialog({
      title: 'Export print PNG',
      defaultPath: 'line-trace-map.png',
      filters: [{ name: 'Portable Network Graphic', extensions: ['png'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    await fs.writeFile(result.filePath, Buffer.from(payload));
    return { canceled: false, path: result.filePath };
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
