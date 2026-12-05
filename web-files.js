function download(data, filename, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { canceled: false, path: filename };
}

function openJson() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    document.body.append(input);
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return resolve({ canceled: true });
      try { resolve({ canceled: false, path: file.name, data: await file.text() }); }
      catch (error) { reject(error); }
    }, { once: true });
    input.addEventListener('cancel', () => { input.remove(); resolve({ canceled: true }); }, { once: true });
    input.click();
  });
}

export const browserFiles = {
  saveProject: async (data) => download(data, 'mugna-map.json', 'application/json'),
  loadProject: openJson,
  exportSvg: async (payload) => {
    const svg = typeof payload === 'string' ? payload : payload.svg;
    const filename = typeof payload === 'string' ? 'mugna-map.svg' : payload.filename;
    return download(svg, filename, 'image/svg+xml');
  },
  exportPng: async (bytes) => download(bytes, 'mugna-map.png', 'image/png'),
  exportPdf: async () => { throw new Error('PDF export is available in the desktop app. Use print-size SVG or PNG in the web app.'); },
  loadPrintFonts: async () => ({}),
};
