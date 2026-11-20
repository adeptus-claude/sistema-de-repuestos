// Se importa antes que el resto de la app: si falta configuración, el servidor
// se detiene con un mensaje claro en vez de arrancar y fallar en cada petición.
// Caso típico: un clon nuevo del repositorio sin backend/.env (no se versiona).
const REQUERIDAS = [
  'DATABASE_URL',
  'DIRECT_URL',
  'JWT_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]

const faltantes = REQUERIDAS.filter((nombre) => !process.env[nombre])

if (faltantes.length) {
  console.error(
    `\nFalta configuración del backend: ${faltantes.join(', ')}\n` +
      'Copia backend/.env.example como backend/.env y completa los valores reales\n' +
      '(pídelos a quien administre el proyecto). Ver backend/README.md.\n',
  )
  process.exit(1)
}
