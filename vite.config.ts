import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Served from nakulpatel0306.github.io/lumen/ on GitHub Pages.
  base: process.env.GITHUB_ACTIONS ? '/lumen/' : '/',
  // three.js alone is most of the main chunk; it has to load before the body can render.
  build: { chunkSizeWarningLimit: 1500 },
})
