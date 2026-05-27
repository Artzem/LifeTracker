import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { createRequire } from 'module'

// Use createRequire to load CJS PostCSS plugins without async hacks.
// This bypasses postcss.config.js entirely (Vite ignores external config
// when css.postcss is set inline).
const require = createRequire(import.meta.url)

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        require('tailwindcss'),
        require('autoprefixer'),
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'supabase': ['@supabase/supabase-js'],
          'charts': ['recharts'],
          'motion': ['framer-motion'],
          'dnd': ['@hello-pangea/dnd'],
          'dates': ['date-fns'],
        },
      },
    },
  },
})
