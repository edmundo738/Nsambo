import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { copyFileSync } from 'node:fs'

// Build estático do voo livre 3D do Cúanda (base './' para a shell Tauri/WebView2).
// Tauri serve por convenção <frontendDist>/index.html na raiz → emitimos a cópia.
export default defineConfig({
  base: './',
  publicDir: false,   // o Cúanda não usa assets públicos — não embutir os do backrooms
  build: {
    outDir: 'dist-cuanda',
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: { input: { cuanda: resolve(__dirname, 'cuanda.html'), city: resolve(__dirname, 'city.html') } }
  },
  preview: { allowedHosts: true },   // preview do Arena (host *.e2b.app)
  plugins: [
    {
      name: 'emit-index-html',
      closeBundle() {
        copyFileSync(resolve(__dirname, 'dist-cuanda/cuanda.html'), resolve(__dirname, 'dist-cuanda/index.html'))
        console.log('dist-cuanda/index.html ✓ (cópia para a shell Tauri)')
      }
    }
  ]
})
