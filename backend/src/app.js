import express from 'express'
import cors from 'cors'
import { prisma } from './lib/prisma.js'
import { authRouter } from './routes/auth.routes.js'
import { catalogosRouter } from './routes/catalogos.routes.js'
import { tecnicosRouter } from './routes/tecnicos.routes.js'
import { publicacionesRouter } from './routes/publicaciones.routes.js'
import { solicitudesRouter } from './routes/solicitudes.routes.js'
import { operacionesRouter } from './routes/operaciones.routes.js'
import { notificacionesRouter } from './routes/notificaciones.routes.js'
import { adminRouter } from './routes/admin.routes.js'

export const app = express()

// El navegador pide permiso (OPTIONS) antes de cada consulta desde otro dominio.
// Con maxAge lo recuerda, en vez de repetirlo y duplicar la espera.
app.use(cors({ maxAge: 86400 }))
app.use(express.json())

app.get('/api/health', async (req, res) => {
  const zonas = await prisma.zona.count()
  res.json({ ok: true, zonas })
})

app.use('/api/auth', authRouter)
app.use('/api', catalogosRouter)
app.use('/api/tecnicos', tecnicosRouter)
app.use('/api/publicaciones', publicacionesRouter)
app.use('/api/solicitudes', solicitudesRouter)
app.use('/api/operaciones', operacionesRouter)
app.use('/api/notificaciones', notificacionesRouter)
app.use('/api/admin', adminRouter)

app.use((req, res) => {
  res.status(404).json({ ok: false, error: 'Ruta no encontrada.' })
})

app.use((err, req, res, next) => {
  if (err.status) {
    return res.status(err.status).json({ ok: false, error: err.message })
  }
  console.error(err)
  res.status(500).json({ ok: false, error: 'Error interno del servidor.' })
})
