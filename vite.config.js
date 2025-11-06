/* eslint-env node */
import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_PROXY_TARGET || 'https://oxygen.cool',
          changeOrigin: true,
          secure: false,
          // 保留 /api 前缀，让后端按 /api/... 接口接收
        },
      },
    },
  }
})
