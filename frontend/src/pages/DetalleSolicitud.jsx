import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Alerta,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Field,
  Icon,
  Input,
  Modal,
  FotoRepuesto,
  PageHeader,
  Textarea,
  Thumb,
} from '../components/ui'
import {
  bs,
  codigoSolicitud,
  ETIQUETA_ENTREGA,
  ETIQUETA_OPERACION,
  ETIQUETA_SOLICITUD,
  fechaHora,
  tonoEstado,
} from '../lib/format'

/** Línea de tiempo del flujo acordado: solicitud → respuesta → reserva → entrega → operación. */
function Linea({ solicitud }) {
  const pasos = [
    {
      t: 'Solicitud enviada',
      d: fechaHora(solicitud.creadaEn),
      hecho: true,
    },
    {
      t:
        solicitud.estado === 'rechazada'
          ? 'Solicitud rechazada'
          : solicitud.estado === 'cancelada'
            ? 'Solicitud cancelada'
            : 'Solicitud aceptada',
      d: solicitud.respondidaEn ? fechaHora(solicitud.respondidaEn) : 'Esperando al vendedor',
      hecho: solicitud.estado !== 'pendiente',
      fallo: ['rechazada', 'cancelada'].includes(solicitud.estado),
    },
    {
      t: 'Unidades reservadas',
      d:
        solicitud.estado === 'aceptada'
          ? `${solicitud.cantidad} ${solicitud.cantidad === 1 ? 'unidad' : 'unidades'} comprometidas`
          : 'No aplica',
      hecho: solicitud.estado === 'aceptada',
    },
    {
      t: 'Entrega coordinada',
      d: solicitud.coordinacion
        ? `${solicitud.coordinacion.fecha} ${solicitud.coordinacion.hora}`
        : 'Sin datos registrados',
      hecho: !!solicitud.coordinacion,
    },
    {
      t: 'Entrega confirmada por el vendedor',
      d:
        solicitud.entrega === 'finalizada'
          ? 'Inventario descontado y operación registrada'
          : 'Pendiente',
      hecho: solicitud.entrega === 'finalizada',
    },
  ]

  return (
    <ol className="flex flex-col">
      {pasos.map((p, i) => (
        <li key={p.t} className="flex gap-space-md">
          <div className="flex flex-col items-center">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                p.fallo
                  ? 'bg-[#fef2f2] text-[#991b1b]'
                  : p.hecho
                    ? 'bg-[#ecfdf5] text-[#065f46]'
                    : 'bg-surface-container-low text-outline'
              }`}
            >
              <Icon name={p.fallo ? 'close' : p.hecho ? 'check' : 'schedule'} size={16} />
            </span>
            {i < pasos.length - 1 && (
              <span
                className={`w-px flex-1 my-1 ${p.hecho && !p.fallo ? 'bg-[#a7f3d0]' : 'bg-outline-variant'}`}
              />
            )}
          </div>
          <div className={`pb-space-lg ${i === pasos.length - 1 ? 'pb-0' : ''}`}>
            <p
              className={`font-label-md text-label-md ${p.hecho || p.fallo ? 'text-on-surface' : 'text-on-surface-variant'}`}
            >
              {p.t}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">{p.d}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Dato({ etiqueta, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
        {etiqueta}
      </span>
      <span className="font-body-md text-body-md text-on-surface">{children}</span>
    </div>
  )
}

export default function DetalleSolicitud() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    usuarioId,
    solicitudes,
    operaciones,
    publicacionPorId,
    tecnicoPorId,
    zonaPorId,
    categoriaPorId,
    responderSolicitud,
    cancelarSolicitud,
    guardarCoordinacion,
    confirmarEntrega,
    disponibles,
  } = useDemo()

  const solicitud = solicitudes.find((s) => s.id === id)

  const [modal, setModal] = useState(null) // 'aceptar' | 'rechazar' | 'cancelar' | 'confirmar'
  const [error, setError] = useState('')
  const [coord, setCoord] = useState(
    solicitud?.coordinacion || { fecha: '', hora: '', observaciones: '' },
  )
  const hoyISO = new Date().toISOString().slice(0, 10)

  if (!solicitud) {
    return (
      <Card>
        <EmptyState
          icon="search_off"
          titulo="Solicitud no encontrada"
          action={<Button onClick={() => navigate('/solicitudes')}>Ver mis solicitudes</Button>}
        />
      </Card>
    )
  }

  const pub = publicacionPorId(solicitud.publicacionId)
  const vendedor = tecnicoPorId(solicitud.vendedorId)
  const comprador = tecnicoPorId(solicitud.compradorId)
  const soyVendedor = solicitud.vendedorId === usuarioId
  const soyComprador = solicitud.compradorId === usuarioId
  const operacion = operaciones.find((o) => o.solicitudId === solicitud.id)

  const puedeResponder = soyVendedor && solicitud.estado === 'pendiente'
  const puedeCoordinar =
    solicitud.estado === 'aceptada' && solicitud.entrega !== 'finalizada'
  const puedeConfirmar =
    soyVendedor && solicitud.estado === 'aceptada' && solicitud.entrega !== 'finalizada'
  const puedeCancelar =
    ['pendiente', 'aceptada'].includes(solicitud.estado) && solicitud.entrega !== 'finalizada'

  const ejecutar = async (accion) => {
    setError('')
    let r
    if (accion === 'aceptar') r = await responderSolicitud(solicitud.id, 'aceptada')
    else if (accion === 'rechazar') r = await responderSolicitud(solicitud.id, 'rechazada')
    else if (accion === 'cancelar') r = await cancelarSolicitud(solicitud.id)
    else if (accion === 'confirmar') r = await confirmarEntrega(solicitud.id)
    if (!r?.ok) return setError(r?.error || 'No se pudo completar la acción.')
    setModal(null)
    if (accion === 'confirmar' && r.operacionId) navigate(`/operaciones/${r.operacionId}`)
  }

  const guardarCoord = async (e) => {
    e.preventDefault()
    setError('')
    if (!coord.fecha || !coord.hora) return setError('Completa la fecha y la hora.')
    if (new Date(`${coord.fecha}T${coord.hora}`).getTime() < Date.now())
      return setError('La fecha y hora de entrega no pueden estar en el pasado.')
    const r = await guardarCoordinacion(solicitud.id, coord)
    if (!r.ok) return setError(r.error)
  }

  return (
    <>
      <PageHeader
        breadcrumb={
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant mb-space-xs">
            <Link to="/solicitudes" className="hover:underline text-primary">
              Solicitudes
            </Link>
            <Icon name="chevron_right" size={16} />
            <span className="tnum">{codigoSolicitud(solicitud)}</span>
          </nav>
        }
        titulo={`Solicitud ${codigoSolicitud(solicitud)}`}
        descripcion={
          <span className="flex items-center gap-space-sm flex-wrap">
            <Badge tono={tonoEstado(solicitud.estado)}>
              {ETIQUETA_SOLICITUD[solicitud.estado]}
            </Badge>
            {solicitud.entrega && (
              <Badge tono={tonoEstado(solicitud.entrega)}>
                {ETIQUETA_OPERACION[solicitud.entrega]}
              </Badge>
            )}
            <Badge tono="info">{ETIQUETA_ENTREGA[solicitud.modalidadEntrega]}</Badge>
            <span className="text-outline">·</span>
            <span>{soyVendedor ? 'Eres el vendedor' : 'Eres el comprador'}</span>
          </span>
        }
        acciones={
          <>
            {puedeResponder && (
              <>
                <Button variant="success" icon="check" onClick={() => setModal('aceptar')}>
                  Aceptar y reservar
                </Button>
                <Button variant="secondary" icon="close" onClick={() => setModal('rechazar')}>
                  Rechazar
                </Button>
              </>
            )}
            {puedeConfirmar && (
              <Button icon="task_alt" onClick={() => setModal('confirmar')}>
                Confirmar entrega
              </Button>
            )}
            {puedeCancelar && !puedeResponder && (
              <Button variant="secondary" icon="undo" onClick={() => setModal('cancelar')}>
                Cancelar solicitud
              </Button>
            )}
            {operacion && (
              <Button
                variant="secondary"
                icon="receipt_long"
                onClick={() => navigate(`/operaciones/${operacion.id}`)}
              >
                Ver operación
              </Button>
            )}
          </>
        }
      />

      {error && (
        <Alerta tono="error" titulo="No se pudo completar">
          {error}
        </Alerta>
      )}

      {solicitud.estado === 'aceptada' && solicitud.entrega !== 'finalizada' && (
        <Alerta tono="aviso" titulo="Unidades reservadas">
          {solicitud.cantidad} {solicitud.cantidad === 1 ? 'unidad' : 'unidades'} de "{pub?.nombre}"{' '}
          {solicitud.cantidad === 1 ? 'está comprometida' : 'están comprometidas'} para esta
          solicitud.{' '}
          {soyVendedor
            ? 'Confirma la entrega cuando hayas entregado el repuesto.'
            : 'El vendedor confirmará la entrega en el sistema.'}
        </Alerta>
      )}

      {solicitud.entrega === 'finalizada' && (
        <Alerta tono="exito" titulo="Entrega confirmada">
          El inventario fue actualizado y la operación quedó registrada en el historial.
        </Alerta>
      )}

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <div className="xl:col-span-2 flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="inventory_2" title="Repuesto solicitado" />
            <div className="flex flex-col sm:flex-row items-start gap-space-lg">
              <FotoRepuesto
                categoriaId={pub?.categoriaId}
                imagenUrl={pub?.imagenUrl}
                nombre={pub?.nombre}
                className="w-full sm:w-40 h-32 rounded-lg border border-outline-variant/60 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-headline-md text-headline-md text-on-surface">{pub?.nombre}</p>
                <p className="font-label-sm text-label-sm text-outline tnum mt-0.5">{pub?.sku}</p>
                <div className="flex flex-wrap gap-space-xs mt-space-sm">
                  <Badge tono="info">{categoriaPorId(pub?.categoriaId)?.nombre}</Badge>
                  <Badge tono="neutro">{pub?.marca}</Badge>
                  {pub?.modelos.map((m) => (
                    <Badge key={m} tono="neutro">
                      {m}
                    </Badge>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-md mt-space-lg pt-space-md border-t border-outline-variant">
                  <Dato etiqueta="Cantidad solicitada">
                    <span className="tnum font-semibold">{solicitud.cantidad}</span>
                  </Dato>
                  <Dato etiqueta="Precio publicado">
                    <span className="tnum">{bs(pub?.precio || 0)}</span>
                  </Dato>
                  <Dato etiqueta="Referencia total">
                    <span className="tnum font-semibold">
                      {bs((pub?.precio || 0) * solicitud.cantidad)}
                    </span>
                  </Dato>
                </div>
                <p className="font-label-sm text-label-sm text-outline mt-space-sm">
                  Monto de referencia. El precio final se acuerda presencialmente y el pago es
                  fuera de la plataforma.
                </p>
              </div>
            </div>
          </Card>

          {solicitud.nota && (
            <Card>
              <CardTitle icon="sticky_note_2" title="Nota del comprador" />
              <p className="font-body-md text-body-md text-on-surface-variant whitespace-pre-line">
                {solicitud.nota}
              </p>
            </Card>
          )}

          <Card>
            <CardTitle
              icon="local_shipping"
              title="Coordinación de entrega"
              hint={
                puedeCoordinar
                  ? 'Registra el punto, la fecha y la hora acordados. Ambos técnicos ven estos datos.'
                  : 'Datos de la coordinación acordada.'
              }
            />

            {solicitud.estado !== 'aceptada' ? (
              <EmptyState
                icon="event_busy"
                titulo="Aún no hay entrega que coordinar"
                detalle={
                  solicitud.estado === 'pendiente'
                    ? 'La coordinación se habilita cuando el vendedor acepta la solicitud.'
                    : 'Esta solicitud no sigue activa.'
                }
              />
            ) : puedeCoordinar ? (
              <form onSubmit={guardarCoord} className="flex flex-col gap-space-md">
                <Dato etiqueta="Lugar de entrega">
                  {solicitud.modalidadEntrega === 'presencial'
                    ? `Recoges en el taller del vendedor: ${vendedor?.taller} — ${vendedor?.direccion}`
                    : `El vendedor lo envía desde: ${vendedor?.taller} — ${vendedor?.direccion}`}
                </Dato>
                <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                  <Field label="Fecha" required>
                    <Input
                      type="date"
                      min={hoyISO}
                      value={coord.fecha}
                      onChange={(e) => setCoord({ ...coord, fecha: e.target.value })}
                    />
                  </Field>
                  <Field label="Hora" required>
                    <Input
                      type="time"
                      value={coord.hora}
                      onChange={(e) => setCoord({ ...coord, hora: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="Observaciones"
                    className="sm:col-span-2"
                    hint="Opcional. Referencias del lugar o indicaciones para el envío."
                  >
                    <Textarea
                      value={coord.observaciones}
                      onChange={(e) => setCoord({ ...coord, observaciones: e.target.value })}
                      rows={3}
                    />
                  </Field>
                </div>
                <div className="flex items-center justify-end gap-space-sm">
                  <Button type="submit" icon="save" variant="secondary">
                    Guardar coordinación
                  </Button>
                </div>
                <p className="font-body-sm text-body-sm text-outline flex items-start gap-space-xs">
                  <Icon name="info" size={16} className="mt-0.5 shrink-0" />
                  La plataforma no hace seguimiento del envío. Estos datos son solo un registro
                  compartido entre ambos técnicos.
                </p>
              </form>
            ) : (
              <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                <Dato etiqueta="Lugar de entrega" className="sm:col-span-2">
                  {solicitud.modalidadEntrega === 'presencial'
                    ? `Taller del vendedor: ${vendedor?.taller} — ${vendedor?.direccion}`
                    : `Envío desde: ${vendedor?.taller} — ${vendedor?.direccion}`}
                </Dato>
                <Dato etiqueta="Fecha y hora">
                  {solicitud.coordinacion
                    ? `${solicitud.coordinacion.fecha} · ${solicitud.coordinacion.hora}`
                    : '—'}
                </Dato>
                <Dato etiqueta="Observaciones" className="sm:col-span-2">
                  {solicitud.coordinacion?.observaciones || '—'}
                </Dato>
              </div>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="timeline" title="Estado del flujo" />
            <Linea solicitud={solicitud} />
          </Card>

          <Card>
            <CardTitle icon="group" title="Participantes" />
            <div className="flex flex-col gap-space-lg">
              {[
                { rol: 'Vendedor', t: vendedor, yo: soyVendedor },
                { rol: 'Comprador', t: comprador, yo: soyComprador },
              ].map((p) => (
                <div key={p.rol} className="flex flex-col gap-space-xs">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary flex items-center gap-space-xs">
                    {p.rol}
                    {p.yo && <Badge tono="info">Tú</Badge>}
                  </span>
                  <span className="font-headline-sm text-headline-sm text-on-surface">
                    {p.t?.taller}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {p.t?.nombreCorto}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs">
                    <Icon name="location_on" size={16} className="text-outline" />
                    {zonaPorId(p.t?.zonaId)?.nombre}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs tnum">
                    <Icon name="call" size={16} className="text-outline" />
                    {p.t?.celular}
                  </span>
                  <Link
                    to={`/tecnicos/${p.t?.id}`}
                    className="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-space-xs w-fit"
                  >
                    <Icon name="person" size={14} />
                    Ver perfil completo
                  </Link>
                </div>
              ))}
            </div>
          </Card>

          {puedeConfirmar && (
            <Card className="bg-surface-container-low">
              <p className="font-body-sm text-body-sm text-on-surface-variant flex items-start gap-space-sm">
                <Icon name="task_alt" size={18} className="text-primary mt-0.5 shrink-0" />
                <span>
                  La confirmación de entrega la hace el vendedor. Al confirmar, se descuentan{' '}
                  <strong className="tnum">{solicitud.cantidad}</strong> unidades del inventario y
                  se registra la operación.
                </span>
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* Modales de acción */}
      <Modal
        abierto={modal === 'aceptar'}
        onClose={() => setModal(null)}
        titulo="Aceptar y reservar"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button variant="success" icon="check" onClick={() => ejecutar('aceptar')}>
              Aceptar y reservar
            </Button>
          </>
        }
      >
        <p className="font-body-md text-body-md text-on-surface-variant">
          Se reservarán <strong className="tnum">{solicitud.cantidad}</strong>{' '}
          {solicitud.cantidad === 1 ? 'unidad' : 'unidades'} de "{pub?.nombre}". Quedan{' '}
          <strong className="tnum">{disponibles(pub)}</strong> disponibles ahora mismo. El
          comprador recibirá una notificación interna.
        </p>
      </Modal>

      <Modal
        abierto={modal === 'rechazar'}
        onClose={() => setModal(null)}
        titulo="Rechazar solicitud"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Volver
            </Button>
            <Button variant="danger" icon="close" onClick={() => ejecutar('rechazar')}>
              Rechazar solicitud
            </Button>
          </>
        }
      >
        <p className="font-body-md text-body-md text-on-surface-variant">
          No se reservará ninguna unidad y el repuesto seguirá disponible para los demás técnicos.
          El comprador será notificado del rechazo.
        </p>
      </Modal>

      <Modal
        abierto={modal === 'cancelar'}
        onClose={() => setModal(null)}
        titulo="Cancelar solicitud"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Volver
            </Button>
            <Button variant="danger" icon="undo" onClick={() => ejecutar('cancelar')}>
              Cancelar solicitud
            </Button>
          </>
        }
      >
        <p className="font-body-md text-body-md text-on-surface-variant">
          {solicitud.estado === 'aceptada'
            ? `Se liberarán las ${solicitud.cantidad} unidades reservadas y volverán a estar disponibles para otros técnicos.`
            : 'La solicitud quedará cancelada y el vendedor será notificado.'}
        </p>
      </Modal>

      <Modal
        abierto={modal === 'confirmar'}
        onClose={() => setModal(null)}
        titulo="Confirmar entrega del repuesto"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Todavía no
            </Button>
            <Button icon="task_alt" onClick={() => ejecutar('confirmar')}>
              Confirmar entrega
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-space-md">
          <p className="font-body-md text-body-md text-on-surface-variant">
            Confirma únicamente si ya entregaste el repuesto al comprador.
          </p>
          <dl className="grid grid-cols-2 gap-space-md bg-surface-container-low rounded-lg p-space-md">
            <div>
              <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                Repuesto
              </dt>
              <dd className="font-body-md text-body-md">{pub?.nombre}</dd>
            </div>
            <div>
              <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                Cantidad entregada
              </dt>
              <dd className="font-currency-lg text-currency-lg tnum">{solicitud.cantidad}</dd>
            </div>
            <div>
              <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                Comprador
              </dt>
              <dd className="font-body-md text-body-md">{comprador?.nombreCorto}</dd>
            </div>
            <div>
              <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                Modalidad
              </dt>
              <dd className="font-body-md text-body-md">
                {ETIQUETA_ENTREGA[solicitud.modalidadEntrega]}
              </dd>
            </div>
          </dl>
          <Alerta tono="aviso" titulo="Esta acción actualiza el inventario">
            Se descontarán {solicitud.cantidad}{' '}
            {solicitud.cantidad === 1 ? 'unidad' : 'unidades'} de tu publicación y la operación
            quedará registrada en el historial de ambos técnicos.
          </Alerta>
        </div>
      </Modal>
    </>
  )
}
