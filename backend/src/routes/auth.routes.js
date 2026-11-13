import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { firmarToken } from '../lib/jwt.js'
import { requiereAuth } from '../middleware/auth.js'

export const authRouter = Router()

function sinPassword(usuario) {
  const { passwordHash, ...resto } = usuario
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
