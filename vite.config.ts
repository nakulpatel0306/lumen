import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Only in production: the dev server relies on inline scripts for hot reload.
// wasm-unsafe-eval lets the meshopt decoder compile; the tutor talks only to Anthropic.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://api.anthropic.com",
  "worker-src 'self' blob:",
].join('; ')

function contentSecurityPolicy(): Plugin {
  return {
    name: 'lumen-csp',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
  }
}

export default defineConfig({
  plugins: [react(), contentSecurityPolicy()],
  // Served from nakulpatel0306.github.io/lumen/ on GitHub Pages.
  base: process.env.GITHUB_ACTIONS ? '/lumen/' : '/',
  // three.js alone is most of the main chunk; it has to load before the body can render.
  build: { chunkSizeWarningLimit: 1500 },
})
