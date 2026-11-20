import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// El backend corre en la misma máquina que el servidor de Vite. Vite reenvía
// /api (y /uploads, fotos antiguas) al backend, así un celular u otra PC de la
// misma red solo necesita llegar al puerto 5173: "localhost" en el navegador de
// otro dispositivo apuntaría a ese dispositivo, no a esta máquina.
const BACKEND = 'http://localhost:4000'
const proxy = { '/api': BACKEND, '/uploads': BACKEND }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // host: true escucha en todas las interfaces (no solo localhost) para que
  // otros dispositivos de la red puedan abrir la app.
  server: { host: true, proxy },
  preview: { host: true, proxy },
})
