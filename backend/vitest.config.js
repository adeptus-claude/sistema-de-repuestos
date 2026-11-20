import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup/entorno.js'],
    // Las pruebas usan una base real en la nube (~200 ms por consulta):
    // tiempos generosos y en serie, para no competir por la base.
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    sequence: { concurrent: false },
  },
})
