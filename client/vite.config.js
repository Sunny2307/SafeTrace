import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['three', '@react-three/fiber', '@react-three/drei'],
  },
  build: {
    commonjsOptions: {
      include: [/node_modules\/three/, /node_modules\/@react-three/],
    },
  },
  assetsInclude: ['**/*.gltf', '**/*.bin'], // Include GLTF and .bin files
});