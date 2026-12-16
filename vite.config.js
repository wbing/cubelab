import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages 项目页路径，与仓库名 cubelab 保持一致
  base: '/cubelab/',
  build: {
    outDir: 'dist3d',
    emptyOutDir: false
  }
})
