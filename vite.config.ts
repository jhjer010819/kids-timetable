import { copyFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function siteBase(): string {
  const raw = process.env.VITE_BASE_PATH?.trim()
  if (!raw || raw === '/') return '/'
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

// https://vite.dev/config/
export default defineConfig({
  base: siteBase(),
  plugins: [
    react(),
    {
      name: 'spa-fallback',
      apply: 'build',
      closeBundle() {
        copyFileSync('dist/index.html', 'dist/404.html')
        // GitHub Pages serves /create from create.html, so deep links answer 200
        // instead of falling through to 404.html.
        copyFileSync('dist/index.html', 'dist/create.html')
        copyFileSync('dist/index.html', 'dist/preview.html')
      },
    },
  ],
})
