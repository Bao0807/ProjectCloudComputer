import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const resolveSrc = (subpath: string) => path.resolve(__dirname, 'src', subpath);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@app': resolveSrc('app'),
      '@common': resolveSrc('common'),
      '@features': resolveSrc('features'),
      '@stores': resolveSrc('stores'),
      '@services': resolveSrc('services'),
      '@lib': resolveSrc('lib'),
      '@mocks': resolveSrc('mocks')
    }
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
