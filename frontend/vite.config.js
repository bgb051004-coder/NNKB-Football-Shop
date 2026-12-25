import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Thư viện này chỉ tải khi mở cửa sổ thử áo. Chuẩn bị sẵn để máy dev không tự tải lại trang ở lần mở đầu.
  optimizeDeps: { include: ['@mediapipe/tasks-vision'] },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
