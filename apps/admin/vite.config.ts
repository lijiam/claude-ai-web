import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'dev-deploy' ? '/dev/admin/' : '/admin/',
  server: { port: 5174, proxy: { '/api': 'http://localhost:3001' } },
  build: { outDir: 'dist' },
}))
