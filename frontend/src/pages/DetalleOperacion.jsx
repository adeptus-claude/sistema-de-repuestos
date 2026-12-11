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
  Estrellas,
  Field,
  Icon,
  FotoRepuesto,
  PageHeader,
  Reputacion,
  SelectorEstrellas,
  Textarea,
} from '../components/ui'
import {
  bs,
  codigoOperacion,
  codigoSolicitud,
  ETIQUETA_ENTREGA,
  ETIQUETA_OPERACION,
  fechaHora,
  tonoEstado,
} from '../lib/format'

const MAX_COMENTARIO = 500

function CalificacionMostrada({ calificacion }) {
  return (
    <div className="flex flex-col gap-space-xs">
      <span className="flex items-center gap-space-sm">
        <Estrellas valor={calificacion.estrellas} size={20} />
        <span className="font-label-sm text-label-sm text-outline">
          {fechaHora(calificacion.creadaEn)}
        </span>
      </span>
      {calificacion.comentarioOculto ? (
        <p className="font-body-sm text-body-sm text-outline italic">
          El administrador ocultó este comentario.
        </p>
      ) : (
        calificacion.comentario && (
          <p className="font-body-md text-body-md text-on-surface whitespace-pre-line">
            “{calificacion.comentario}”
          </p>
        )
      )}
    </div>
  )
}

// Cada participante califica una vez al otro. Es definitiva: tras enviarla
// solo se muestra.
function TarjetaCalificaciones({ op, otro }) {
  const { usuarioId, calificarOperacion } = useDemo()
  const [estrellas, setEstrellas] = useState(0)
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const mia = op.calificaciones?.find((c) => c.autorId === usuarioId)
  const recibida = op.calificaciones?.find((c) => c.calificadoId === usuarioId)

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    if (!estrellas) return setError('Elige de 1 a 5 estrellas.')
    setEnviando(true)
    const r = await calificarOperacion(op.id, { estrellas, comentario: comentario.trim() })
    setEnviando(false)
    if (!r.ok) setError(r.error)
  }

  return (
    <Card>
      <CardTitle icon="star" title="Calificaciones" />
      <div className="flex flex-col gap-space-lg">
        <section className="flex flex-col gap-space-sm">
          <h3 className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
            Tu calificación a {otro?.nombreCorto || 'la otra parte'}
          </h3>
          {mia ? (
            <CalificacionMostrada calificacion={mia} />
          ) : (
            <form onSubmit={enviar} className="flex flex-col gap-space-md">
              {error && (
                <Alerta tono="error" titulo="No se pudo enviar">
                  {error}
                </Alerta>
              )}
              <SelectorEstrellas valor={estrellas} onChange={setEstrellas} />
              <Field
                label="Comentario (opcional)"
                hint={`${comentario.length}/${MAX_COMENTARIO} · Cuenta cómo fue la entrega, la calidad del repuesto o la puntualidad.`}
              >
                <Textarea
                  value={comentario}
                  maxLength={MAX_COMENTARIO}
                  onChange={(e) => setComentario(e.target.value)}
                  placeholder="Ej.: Repuesto original, entrega puntual en el taller."
                />
              </Field>
              <div className="flex flex-wrap items-center gap-space-md">
                <Button type="submit" icon="send" disabled={enviando}>
                  {enviando ? 'Enviando...' : 'Enviar calificación'}
                </Button>
                <span className="font-body-sm text-body-sm text-outline flex items-center gap-space-xs">
                  <Icon name="info" size={16} />
                  Una vez enviada no se puede modificar.
                </span>
              </div>
            </form>
          )}
        </section>

        <section className="flex flex-col gap-space-sm pt-space-md border-t border-outline-variant">
          <h3 className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
            Calificación que recibiste
          </h3>
          {recibida ? (
            <CalificacionMostrada calificacion={recibida} />
          ) : (
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {otro?.nombreCorto || 'La otra parte'} todavía no te calificó.
            </p>
          )}
        </section>
      </div>
    </Card>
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

export default function DetalleOperacion() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    usuarioId,
    operaciones,
    solicitudes,
    publicacionPorId,
    tecnicoPorId,
    zonaPorId,
    categoriaPorId,
  } = useDemo()

  const op = operaciones.find((o) => o.id === id)

  if (!op) {
    return (
      <Card>
        <EmptyState
          icon="search_off"
          titulo="Operación no encontrada"
          action={<Button onClick={() => navigate('/operaciones')}>Ver historial</Button>}
        />
      </Card>
    )
  }

  const pub = publicacionPorId(op.publicacionId)
  const solicitud = solicitudes.find((s) => s.id === op.solicitudId)
  const vendedor = tecnicoPorId(op.vendedorId)
  const comprador = tecnicoPorId(op.compradorId)
  const soyVendedor = op.vendedorId === usuarioId
  const total = op.cantidad * op.precioPublicado

  return (
    <>
      <PageHeader
        breadcrumb={
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant mb-space-xs">
            <Link to="/operaciones" className="hover:underline text-primary">
              Mis operaciones
            </Link>
            <Icon name="chevron_right" size={16} />
            <span className="tnum">{codigoOperacion(op)}</span>
          </nav>
        }
        titulo={`Operación ${codigoOperacion(op)}`}
        descripcion={
          <span className="flex items-center gap-space-sm flex-wrap">
            <Badge tono={tonoEstado(op.estado)}>{ETIQUETA_OPERACION[op.estado]}</Badge>
            <Badge tono={soyVendedor ? 'info' : 'neutro'}>
              {soyVendedor ? 'Venta registrada' : 'Compra registrada'}
            </Badge>
            <span className="text-outline">·</span>
            <span>{fechaHora(op.fecha)}</span>
          </span>
        }
        acciones={
          solicitud && (
            <Button
              variant="secondary"
              icon="assignment"
              onClick={() => navigate(`/solicitudes/${solicitud.id}`)}
            >
              Ver solicitud origen
            </Button>
          )
        }
      />

      {op.estado === 'finalizada' ? (
        <Alerta tono="exito" titulo="Entrega confirmada por el vendedor">
          {tecnicoPorId(op.confirmadaPor)?.nombreCorto} confirmó la entrega. El inventario fue
          descontado y esta operación quedó en el historial de ambos técnicos.
        </Alerta>
      ) : (
        <Alerta tono="error" titulo="Operación no concretada">
          La entrega no llegó a realizarse. Las unidades reservadas fueron liberadas.
        </Alerta>
      )}

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <div className="xl:col-span-2 flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="receipt_long" title="Detalle de la operación" />
            <div className="flex flex-col sm:flex-row items-start gap-space-lg">
              <FotoRepuesto
                categoriaId={pub?.categoriaId}
                imagenUrl={pub?.imagenUrl}
                nombre={op.skuNombre}
                className="w-full sm:w-40 h-32 rounded-lg border border-outline-variant/60 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-headline-md text-headline-md text-on-surface">{op.skuNombre}</p>
                <p className="font-label-sm text-label-sm text-outline tnum mt-0.5">{pub?.sku}</p>
                <div className="flex flex-wrap gap-space-xs mt-space-sm">
                  {pub && <Badge tono="info">{categoriaPorId(pub.categoriaId)?.nombre}</Badge>}
                  {pub && <Badge tono="neutro">{pub.marca}</Badge>}
                  {pub?.modelos.map((m) => (
                    <Badge key={m} tono="neutro">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-space-md mt-space-lg pt-space-md border-t border-outline-variant">
              <Dato etiqueta="Cantidad">
                <span className="tnum font-semibold">{op.cantidad}</span>
              </Dato>
              <Dato etiqueta="Precio publicado">
                <span className="tnum">{bs(op.precioPublicado)}</span>
              </Dato>
              <Dato etiqueta="Total de referencia">
                <span className="tnum font-semibold">{bs(total)}</span>
              </Dato>
              <Dato etiqueta="Modalidad de entrega">
                {ETIQUETA_ENTREGA[op.modalidadEntrega]}
              </Dato>
            </dl>

            <p className="font-body-sm text-body-sm text-outline mt-space-md flex items-start gap-space-xs">
              <Icon name="info" size={16} className="mt-0.5 shrink-0" />
              El monto registrado corresponde al precio publicado. El precio final acordado
              presencialmente y el pago quedan fuera del sistema.
            </p>
          </Card>

          {op.estado === 'finalizada' && (
            <TarjetaCalificaciones op={op} otro={soyVendedor ? comprador : vendedor} />
          )}

          {solicitud?.coordinacion && (
            <Card>
              <CardTitle icon="local_shipping" title="Coordinación registrada" />
              <dl className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                <Dato etiqueta="Lugar de entrega">
                  {op.modalidadEntrega === 'presencial'
                    ? `Taller del vendedor: ${vendedor?.taller} — ${vendedor?.direccion}`
                    : `Envío desde: ${vendedor?.taller} — ${vendedor?.direccion}`}
                </Dato>
                <Dato etiqueta="Fecha y hora acordadas">
                  {solicitud.coordinacion.fecha} · {solicitud.coordinacion.hora}
                </Dato>
                <Dato etiqueta="Observaciones" className="sm:col-span-2">
                  {solicitud.coordinacion.observaciones || '—'}
                </Dato>
              </dl>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="group" title="Participantes" />
            <div className="flex flex-col gap-space-lg">
              {[
                { rol: 'Vendedor', t: vendedor, yo: soyVendedor },
                { rol: 'Comprador', t: comprador, yo: !soyVendedor },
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
                  <Reputacion reputacion={p.t?.reputacion} />
                  <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs">
                    <Icon name="location_on" size={16} className="text-outline" />
                    {zonaPorId(p.t?.zonaId)?.nombre}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs tnum">
                    <Icon name="call" size={16} className="text-outline" />
                    {p.t?.celular}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardTitle icon="fact_check" title="Registro del sistema" />
            <dl className="flex flex-col gap-space-md">
              <Dato etiqueta="Código de operación">
                <span className="tnum">{codigoOperacion(op)}</span>
              </Dato>
              <Dato etiqueta="Solicitud origen">
                {solicitud ? (
                  <Link to={`/solicitudes/${solicitud.id}`} className="tnum text-primary hover:underline">
                    {codigoSolicitud(solicitud)}
                  </Link>
                ) : (
                  '—'
                )}
              </Dato>
              <Dato etiqueta="Confirmada por">
                {op.confirmadaPor ? tecnicoPorId(op.confirmadaPor)?.nombreCorto : '—'}
              </Dato>
              <Dato etiqueta="Fecha de registro">{fechaHora(op.fecha)}</Dato>
            </dl>
          </Card>
        </div>
      </div>
    </>
  )
}
