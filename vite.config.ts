import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const webhookBase = env.N8N_WEBHOOK_BASE_URL

  if (!webhookBase) {
    console.warn(
      '[vite] N8N_WEBHOOK_BASE_URL is missing; /api proxy is disabled.',
    )
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: webhookBase
        ? {
            // Webhook n8n memakai path `api/...`, jadi prefix /api dipertahankan.
            '/api': {
              target: webhookBase,
              changeOrigin: true,
            },
          }
        : undefined,
    },
  }
})
