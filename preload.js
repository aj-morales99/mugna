const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lineTraceFiles', {
  saveProject: (payload) => ipcRenderer.invoke('project:save', payload),
  loadProject: () => ipcRenderer.invoke('project:load'),
  exportSvg: (payload) => ipcRenderer.invoke('project:export-svg', payload),
  exportPdf: (payload) => ipcRenderer.invoke('project:export-pdf', payload),
  exportPng: (payload) => ipcRenderer.invoke('project:export-png', payload),
  loadPrintFonts: () => ipcRenderer.invoke('system:print-fonts'),
});
