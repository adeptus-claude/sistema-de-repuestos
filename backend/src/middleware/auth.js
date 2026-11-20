import { verificarToken } from '../lib/jwt.js'
import { prisma } from '../lib/prisma.js'

// Cada petición autenticada necesita el usuario (para saber si sigue activo).
// Con la base en otra región cada consulta cuesta ~200 ms, así que se guarda
// en memoria unos segundos. Suspender o reactivar desde el panel admin llama a
// olvidarUsuario(), así que ese cambio se aplica de inmediato y no espera al TTL.
const TTL_MS = 15_000
const cache = new Map() // usuarioId -> { usuario, vence }

export function olvidarUsuario(usuarioId) {
  cache.delete(usuarioId)
}

async function usuarioDeSesion(id) {
  const guardado = cache.get(id)
  if (guardado && guardado.vence > Date.now()) return guardado.usuario
  const usuario = await prisma.usuario.findUnique({ where: { id }, include: { tecnico: true } })
  if (usuario) cache.set(id, { usuario, vence: Date.now() + TTL_MS })
  else cache.delete(id)
  return usuario
}

export async function requiereAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ ok: false, error: 'Token no proporcionado.' })

  let payload
  try {
    payload = verificarToken(token)
  } catch {
    return res.status(401).json({ ok: false, error: 'Token inválido o expirado.' })
  }

  try {
    const usuario = await usuarioDeSesion(payload.sub)
    if (!usuario || usuario.estado !== 'activo') {
      return res.status(401).json({ ok: false, error: 'Sesión inválida o cuenta suspendida.' })
    }
    req.usuario = usuario
    req.tecnico = usuario.tecnico || null
    next()
  } catch (err) {
    // Un fallo de la base no es un token inválido: que lo maneje el error 500.
    next(err)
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
