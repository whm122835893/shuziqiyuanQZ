import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue({
    // 图片走 public/ 下的运行时绝对路径 /img/...，禁止构建期当作模块解析
    template: { transformAssetUrls: false }
  })],
  base: './',
  server: { host: '0.0.0.0', port: 5173 }
})
