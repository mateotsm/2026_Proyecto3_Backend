import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    // Comparten la base de pruebas: se ejecutan de a un archivo.
    fileParallelism: false,
    // Siempre la base local de pruebas: una DATABASE_URL del entorno (por ejemplo la de Aiven) se ignora.
    env: { DATABASE_URL: '', DB_NAME: 'gym_db_test' },
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
