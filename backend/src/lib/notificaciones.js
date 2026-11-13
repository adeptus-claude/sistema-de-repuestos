export function crearNotificacion(tx, tecnicoId, tipo, titulo, detalle, refs = {}) {
  return tx.notificacion.create({
    data: { tecnicoId, tipo, titulo, detalle, ...refs },
  })
}
