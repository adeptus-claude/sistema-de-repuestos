// Se ejecuta antes de cada archivo de pruebas, antes de importar la app.
//
// Las pruebas crean y borran datos de verdad. Por seguridad, NO corren contra
// la base del equipo salvo que se pida explícitamente:
//
//   TEST_DATABASE_URL=...            base propia para pruebas (recomendado:
//                                    una rama de Neon, ver tests/README.md)
//   PRUEBAS_EN_BASE_COMPARTIDA=1     usar DATABASE_URL del .env. Los datos de
//                                    prueba llevan prefijo y se borran al final,
//                                    pero conviven un rato con los reales.
import 'dotenv/config'
import { vi } from 'vitest'

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
} else if (process.env.PRUEBAS_EN_BASE_COMPARTIDA !== '1') {
  throw new Error(
    '\nLas pruebas necesitan una base de datos para pruebas.\n' +
      '  - Define TEST_DATABASE_URL (recomendado: una rama de Neon), o\n' +
      '  - corre con PRUEBAS_EN_BASE_COMPARTIDA=1 para usar la base del .env.\n' +
      'Detalles en backend/tests/README.md.\n',
  )
}

// La app solo verifica la firma del token; en pruebas basta cualquier secreto.
process.env.JWT_SECRET ||= 'secreto-solo-para-pruebas'

// Cloudinary simulado: publicar con foto no sube nada real.
vi.mock('../../src/lib/upload.js', async (original) => ({
  ...(await original()),
  subirACloudinary: vi.fn(async () => 'https://res.cloudinary.com/pruebas/image/upload/v1/foto.jpg'),
}))
