import { verificarToken } from '../lib/jwt.js'
import { prisma } from '../lib/prisma.js'

export async function requiereAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ ok: false, error: 'Token no proporcionado.' })

  try {
    const payload = verificarToken(token)
    const usuario = await prisma.usuario.findUnique({
      where: { id: payload.sub },
      include: { tecnico: true },
    })
    if (!usuario || usuario.estado !== 'activo') {
      return res.status(401).json({ ok: false, error: 'Sesión inválida o cuenta suspendida.' })
    }
    req.usuario = usuario
    req.tecnico = usuario.tecnico || null
    next()
  } catch {
    return res.status(401).json({ ok: false, error: 'Token inválido o expirado.' })
  }
}

export function requiereTecnico(req, res, next) {
  if (!req.tecnico) {
    return res.status(403).json({ ok: false, error: 'Esta acción requiere una cuenta de técnico.' })
  }
  next()
}

export function requiereAdmin(req, res, next) {
  if (req.usuario.rol !== 'admin') {
    return res.status(403).json({ ok: false, error: 'Esta acción requiere una cuenta de administrador.' })
  }
  next()
}
