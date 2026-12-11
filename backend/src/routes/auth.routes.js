import { Router } from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { prisma } from '../lib/prisma.js'
import { firmarToken } from '../lib/jwt.js'
import { olvidarUsuario, requiereAuth } from '../middleware/auth.js'

export const authRouter = Router()

const ERROR_ADMIN_SIN_RECUPERACION =
  'La contraseña del administrador no se puede recuperar desde aquí.'

function sinPassword(usuario) {
  const { passwordHash, resetToken, resetTokenExp, ...resto } = usuario
  return resto
}

authRouter.post('/register', async (req, res, next) => {
  try {
    const {
      correo,
      password,
      nombres,
      apellidos,
      celular,
      taller,
      direccion,
      zonaId,
      lat,
      lng,
      horario,
    } = req.body

    if (
      !correo ||
      !password ||
      !nombres ||
      !apellidos ||
      !celular ||
      !taller ||
      !direccion ||
      !zonaId ||
      lat == null ||
      lng == null ||
      !horario
    ) {
      return res.status(400).json({ ok: false, error: 'Faltan campos obligatorios.' })
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' })
    }

    const zona = await prisma.zona.findUnique({ where: { id: zonaId } })
    if (!zona) return res.status(400).json({ ok: false, error: 'La zona indicada no existe.' })

    const passwordHash = await bcrypt.hash(password, 10)
    const nombreCorto = `Tec. ${nombres} ${apellidos.split(' ')[0]}`

    const usuario = await prisma.usuario.create({
      data: {
        correo: correo.toLowerCase().trim(),
        passwordHash,
        rol: 'tecnico',
        tecnico: {
          create: {
            nombres,
            apellidos,
            nombreCorto,
            celular,
            taller,
            direccion,
            zonaId,
            lat: Number(lat),
            lng: Number(lng),
            horario,
          },
        },
      },
      include: { tecnico: true },
    })

    const token = firmarToken({ sub: usuario.id, rol: usuario.rol })
    res.status(201).json({ ok: true, token, usuario: sinPassword(usuario) })
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ ok: false, error: 'Ya existe una cuenta con ese correo.' })
    }
    next(err)
  }
})

authRouter.post('/login', async (req, res, next) => {
  try {
    const { correo, password } = req.body
    if (!correo || !password) {
      return res.status(400).json({ ok: false, error: 'Correo y contraseña son obligatorios.' })
    }

    const usuario = await prisma.usuario.findUnique({
      where: { correo: correo.toLowerCase().trim() },
      include: { tecnico: true },
    })
    if (!usuario) return res.status(401).json({ ok: false, error: 'Credenciales inválidas.' })

    const valido = await bcrypt.compare(password, usuario.passwordHash)
    if (!valido) return res.status(401).json({ ok: false, error: 'Credenciales inválidas.' })

    if (usuario.estado !== 'activo') {
      return res
        .status(403)
        .json({ ok: false, error: 'La cuenta está suspendida. Contacta al administrador.' })
    }

    const token = firmarToken({ sub: usuario.id, rol: usuario.rol })
    res.json({ ok: true, token, usuario: sinPassword(usuario) })
  } catch (err) {
    next(err)
  }
})

authRouter.get('/me', requiereAuth, async (req, res, next) => {
  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: req.usuario.id },
      include: { tecnico: { include: { zona: true } } },
    })
    res.json({ ok: true, usuario: sinPassword(usuario) })
  } catch (err) {
    next(err)
  }
})

// Cambiar la contraseña con la sesión abierta (técnicos y administrador).
authRouter.patch('/password', requiereAuth, async (req, res, next) => {
  try {
    const { actual, nueva } = req.body
    if (typeof actual !== 'string' || typeof nueva !== 'string' || !actual || !nueva) {
      return res.status(400).json({ ok: false, error: 'Faltan campos obligatorios.' })
    }
    if (nueva.length < 8) {
      return res
        .status(400)
        .json({ ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' })
    }
    const usuario = await prisma.usuario.findUnique({ where: { id: req.usuario.id } })
    if (!(await bcrypt.compare(actual, usuario.passwordHash))) {
      return res.status(400).json({ ok: false, error: 'La contraseña actual no es correcta.' })
    }
    await prisma.usuario.update({
      where: { id: usuario.id },
      // Un enlace de recuperación pedido antes deja de servir.
      data: { passwordHash: await bcrypt.hash(nueva, 10), resetToken: null, resetTokenExp: null },
    })
    olvidarUsuario(usuario.id)
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

// Modo demo: no se envía un correo real. El enlace se devuelve en la
// respuesta (y se registra en consola) para que la pantalla lo muestre
// directamente. Cambiar por un envío de correo real es solo tocar este
// endpoint — el resto del flujo (token, expiración, restablecer) no cambia.
authRouter.post('/olvide-password', async (req, res, next) => {
  try {
    const correo = (req.body.correo || '').trim().toLowerCase()
    if (!correo) {
      return res.status(400).json({ ok: false, error: 'Indica tu correo electrónico.' })
    }

    const usuario = await prisma.usuario.findUnique({ where: { correo } })
    if (!usuario) {
      return res.status(404).json({ ok: false, error: 'No existe una cuenta con ese correo.' })
    }
    // En modo demo el enlace se muestra en pantalla: si el admin pudiera usarlo,
    // cualquiera que sepa su correo tomaría el control del sistema.
    if (usuario.rol === 'admin') {
      return res.status(403).json({ ok: false, error: ERROR_ADMIN_SIN_RECUPERACION })
    }

    const token = crypto.randomBytes(32).toString('hex')
    const resetTokenExp = new Date(Date.now() + 60 * 60 * 1000)
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { resetToken: token, resetTokenExp },
    })

    console.log(`[recuperación de contraseña] ${correo} -> /restablecer?token=${token}`)
    res.json({ ok: true, token })
  } catch (err) {
    next(err)
  }
})

authRouter.post('/restablecer-password', async (req, res, next) => {
  try {
    const { token, password } = req.body
    if (!token || !password) {
      return res.status(400).json({ ok: false, error: 'Faltan campos obligatorios.' })
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' })
    }

    const usuario = await prisma.usuario.findUnique({ where: { resetToken: token } })
    if (!usuario || !usuario.resetTokenExp || usuario.resetTokenExp.getTime() < Date.now()) {
      return res
        .status(400)
        .json({ ok: false, error: 'El enlace no es válido o ya expiró. Solicita uno nuevo.' })
    }
    if (usuario.rol === 'admin') {
      return res.status(403).json({ ok: false, error: ERROR_ADMIN_SIN_RECUPERACION })
    }
    if (usuario.estado !== 'activo') {
      return res
        .status(403)
        .json({ ok: false, error: 'La cuenta está suspendida. Contacta al administrador.' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const actualizado = await prisma.usuario.update({
      where: { id: usuario.id },
      data: { passwordHash, resetToken: null, resetTokenExp: null },
      include: { tecnico: true },
    })

    const jwt = firmarToken({ sub: actualizado.id, rol: actualizado.rol })
    res.json({ ok: true, token: jwt, usuario: sinPassword(actualizado) })
  } catch (err) {
    next(err)
  }
})
