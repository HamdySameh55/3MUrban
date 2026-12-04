import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    watch: {
      ignored: ['**/ThreeMUrban.Server/**', 'node_modules/.cache'],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5134',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:5134',
        changeOrigin: true,
        secure: false,
      },
      '/images/products': {
        target: 'http://localhost:5134',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
