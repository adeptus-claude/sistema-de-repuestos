import { prisma } from './prisma.js'

export const MAX_COMENTARIO = 500

// La reputación no se guarda: se calcula desde las calificaciones, así nunca
// queda desincronizada. Devuelve un Map tecnicoId -> { promedio, total }.
// Las estrellas de un comentario oculto por el admin siguen contando.
export async function reputacionDe(tecnicoIds) {
  const filas = await prisma.calificacion.groupBy({
    by: ['calificadoId'],
    where: tecnicoIds ? { calificadoId: { in: tecnicoIds } } : {},
    _avg: { estrellas: true },
    _count: { _all: true },
  })
  return new Map(
    filas.map((f) => [
      f.calificadoId,
      { promedio: Math.round(f._avg.estrellas * 10) / 10, total: f._count._all },
    ]),
  )
}

export const SIN_CALIFICACIONES = { promedio: null, total: 0 }

// Lo que ven los técnicos: si el admin ocultó el comentario, el texto no sale
// de la API (solo se indica que fue ocultado).
export function calificacionPublica(c) {
  const { comentarioOculto, ...resto } = c
  return comentarioOculto ? { ...resto, comentario: null, comentarioOculto: true } : resto
}
