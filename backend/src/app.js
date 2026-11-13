import express from 'express'
import cors from 'cors'
import { prisma } from './lib/prisma.js'
import { CARPETA_UPLOADS } from './lib/upload.js'
import { authRouter } from './routes/auth.routes.js'
import { catalogosRouter } from './routes/catalogos.routes.js'
import { tecnicosRouter } from './routes/tecnicos.routes.js'
import { publicacionesRouter } from './routes/publicaciones.routes.js'
import { solicitudesRouter } from './routes/solicitudes.routes.js'
import { operacionesRouter } from './routes/operaciones.routes.js'
import { notificacionesRouter } from './routes/notificaciones.routes.js'

export const app = express()

app.use(cors())
app.use(express.json())
app.use('/uploads', express.static(CARPETA_UPLOADS))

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
