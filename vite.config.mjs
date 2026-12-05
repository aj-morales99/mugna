import { defineConfig } from 'vite';

const desktopScripts = /\s*<script src="tiles\.js"><\/script>[\s\S]*?<script src="renderer\.js"><\/script>/;

export default defineConfig({
  base: './',
  plugins: [{
    name: 'mugna-browser-entry',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(desktopScripts, '\n    <script type="module" src="/web-entry.js"></script>');
      },
    },
  }],
  build: { outDir: 'dist' },
});
