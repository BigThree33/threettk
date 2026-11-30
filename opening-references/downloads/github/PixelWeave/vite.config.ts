import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig(({ mode }) => {
  if (mode === 'lib') {
    return {
      build: {
        lib: {
          entry: resolve(__dirname, 'src/index.ts'),
          name: 'ParticleTextCore',
          fileName: (format) => `particle-text-core.${format === 'es' ? 'js' : 'umd.js'}`,
        },
        outDir: 'dist',
        sourcemap: true,
      },
    };
  } else {
    return {
      root: resolve(__dirname, 'demo'),
      base: './',
      build: {
        outDir: resolve(__dirname, 'dist-demo'),
        emptyOutDir: true,
      },
    };
  }
});
