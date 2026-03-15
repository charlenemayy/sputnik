import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Avoid 504 from proxies/gateways that timeout quickly
    hmr: { clientPort: 5173 },
  },
})
