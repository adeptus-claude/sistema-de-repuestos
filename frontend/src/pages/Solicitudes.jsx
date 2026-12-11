import { useMemo, useState } from 'react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useNavigate } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Alerta,
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Modal,
  PageHeader,
  Select,
  Table,
  Td,
  Thumb,
  Tr,
} from '../components/ui'
import {
  bs,
  codigoSolicitud,
  ETIQUETA_ENTREGA,
  ETIQUETA_OPERACION,
  ETIQUETA_SOLICITUD,
  etiquetaCierre,
  fechaHora,
  tonoEstado,
} from '../lib/format'

export default function Solicitudes() {
  const navigate = useNavigate()
  const {
    usuarioId,
    solicitudes,
    repuestoDe,
    tecnicoPorId,
    responderSolicitud,
    disponibles,
  } = useDemo()

  const [pestania, setPestania] = useState('recibidas')
  const [estado, setEstado] = useState('')
  const [confirmando, setConfirmando] = useState(null) // { solicitud, decision }
  const [error, setError] = useState('')
  const [cuerpo] = useAutoAnimate()

  const recibidas = useMemo(
    () =>
      solicitudes
        .filter((s) => s.vendedorId === usuarioId)
        .sort((a, b) => new Date(b.creadaEn) - new Date(a.creadaEn)),
    [solicitudes, usuarioId],
  )
  const enviadas = useMemo(
    () =>
      solicitudes
        .filter((s) => s.compradorId === usuarioId)
        .sort((a, b) => new Date(b.creadaEn) - new Date(a.creadaEn)),
    [solicitudes, usuarioId],
  )

  const base = pestania === 'recibidas' ? recibidas : enviadas
  // Una solicitud terminada sigue «aceptada» en la base; aquí se muestra aparte.
  const estadoVisible = (s) => (s.entrega === 'finalizada' ? 'finalizada' : s.estado)
  const lista = estado ? base.filter((s) => estadoVisible(s) === estado) : base

  const pendientesRecibidas = recibidas.filter((s) => s.estado === 'pendiente').length
  const pendientesEnviadas = enviadas.filter((s) => s.estado === 'pendiente').length

  const responder = async () => {
    setError('')
    const r = await responderSolicitud(confirmando.solicitud.id, confirmando.decision)
    if (!r.ok) return setError(r.error)
    setConfirmando(null)
  }

  const PESTANIAS = [
    { id: 'recibidas', label: 'Recibidas', n: pendientesRecibidas, total: recibidas.length },
    { id: 'enviadas', label: 'Enviadas', n: pendientesEnviadas, total: enviadas.length },
  ]

  return (
    <>
      <PageHeader
        titulo="Solicitudes"
        descripcion="Al aceptar una solicitud, el sistema reserva las unidades para que no se comprometan dos veces. El precio final y el pago se acuerdan presencialmente."
      />

      <Card padded={false}>
        <div className="flex items-center justify-between gap-space-md px-space-lg pt-space-md border-b border-outline-variant flex-wrap">
          <div className="flex items-center gap-space-xs" role="tablist">
            {PESTANIAS.map((p) => (
              <button
                key={p.id}
                role="tab"
                aria-selected={pestania === p.id}
                type="button"
                onClick={() => {
                  setPestania(p.id)
                  setEstado('')
                }}
                className={`flex items-center gap-space-xs px-space-md h-10 font-label-md text-label-md border-b-2 -mb-px transition-colors ${
                  pestania === p.id
                    ? 'border-primary-container text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {p.label}
                <span className="font-label-sm text-label-sm text-outline tnum">({p.total})</span>
                {p.n > 0 && (
                  <span className="font-label-sm text-label-sm bg-error text-on-error px-1.5 py-0.5 rounded tnum">
                    {p.n}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="pb-space-md">
            <Select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              aria-label="Filtrar por estado"
              className="w-56"
            >
              <option value="">Todos los estados</option>
              <option value="pendiente">Pendientes</option>
              <option value="aceptada">Aceptadas, por entregar</option>
              <option value="finalizada">{pestania === 'recibidas' ? 'Vendidas' : 'Compradas'}</option>
              <option value="rechazada">Rechazadas</option>
              <option value="cancelada">Canceladas</option>
            </Select>
          </div>
        </div>

        {lista.length === 0 ? (
          <EmptyState
            icon="inbox"
            titulo={
              pestania === 'recibidas'
                ? 'Sin solicitudes recibidas'
                : 'No has enviado solicitudes'
            }
            detalle={
              pestania === 'recibidas'
                ? 'Cuando otro técnico solicite uno de tus repuestos, aparecerá aquí.'
                : 'Busca un repuesto en el catálogo y envía una solicitud al técnico que lo tiene.'
            }
            action={
              pestania === 'enviadas' ? (
                <Button icon="manage_search" onClick={() => navigate('/buscar')}>
                  Ir al catálogo
                </Button>
              ) : null
            }
          />
        ) : (
          <Table
            bodyRef={cuerpo}
            columnas={[
              { label: 'Código' },
              { label: 'Repuesto' },
              { label: pestania === 'recibidas' ? 'Comprador' : 'Vendedor' },
              { label: 'Cant.', align: 'right' },
              { label: 'Referencia', align: 'right' },
              { label: 'Estado' },
              { label: 'Acciones', align: 'right' },
            ]}
          >
            {lista.map((s) => {
              const pub = repuestoDe(s)
              const otro = tecnicoPorId(
                pestania === 'recibidas' ? s.compradorId : s.vendedorId,
              )
              return (
                <Tr key={s.id} onClick={() => navigate(`/solicitudes/${s.id}`)}>
                  <Td>
                    <span className="font-label-md text-label-md tnum text-on-surface">
                      {codigoSolicitud(s)}
                    </span>
                    <span className="block font-label-sm text-label-sm text-outline">
                      {fechaHora(s.creadaEn)}
                    </span>
                  </Td>
                  <Td>
                    <span className="flex items-center gap-space-sm">
                      <Thumb categoriaId={pub?.categoriaId} imagenUrl={pub?.imagenUrl} size={36} />
                      <span className="min-w-0">
                        <span className="block font-label-md text-label-md truncate max-w-[12rem]">
                          {pub?.nombre}
                        </span>
                        <span className="block font-label-sm text-label-sm text-outline tnum">
                          {pub?.sku}
                        </span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <span className="block font-body-sm text-body-sm truncate max-w-[12rem]">
                      {otro?.nombreCorto}
                    </span>
                    <span className="block font-label-sm text-label-sm text-outline truncate max-w-[12rem]">
                      {otro?.taller}
                    </span>
                  </Td>
                  <Td align="right" className="tnum font-semibold">
                    {s.cantidad}
                  </Td>
                  <Td align="right" className="tnum font-currency-md text-currency-md">
                    {bs((pub?.precio || 0) * s.cantidad)}
                  </Td>
                  <Td>
                    <span className="flex flex-col items-start gap-1">
                      <Badge tono={tonoEstado(s.estado)}>
                        {s.entrega === 'finalizada'
                          ? etiquetaCierre(pestania === 'recibidas')
                          : ETIQUETA_SOLICITUD[s.estado]}
                      </Badge>
                      <span className="font-label-sm text-label-sm text-outline">
                        {s.entrega && s.entrega !== 'finalizada'
                          ? ETIQUETA_OPERACION[s.entrega]
                          : ETIQUETA_ENTREGA[s.modalidadEntrega]}
                      </span>
                    </span>
                  </Td>
                  <Td align="right">
                    {pestania === 'recibidas' && s.estado === 'pendiente' ? (
                      <span
                        className="flex items-center justify-end gap-space-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="success"
                          icon="check"
                          onClick={() => setConfirmando({ solicitud: s, decision: 'aceptada' })}
                        >
                          Aceptar
                        </Button>
                        <Button
                          variant="secondary"
                          icon="close"
                          onClick={() => setConfirmando({ solicitud: s, decision: 'rechazada' })}
                        >
                          Rechazar
                        </Button>
                      </span>
                    ) : (
                      <Icon name="chevron_right" size={20} className="text-outline" />
                    )}
                  </Td>
                </Tr>
              )
            })}
          </Table>
        )}
      </Card>

      <Modal
        abierto={!!confirmando}
        onClose={() => {
          setConfirmando(null)
          setError('')
        }}
        titulo={
          confirmando?.decision === 'aceptada' ? 'Aceptar solicitud' : 'Rechazar solicitud'
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setConfirmando(null)
                setError('')
              }}
            >
              Cancelar
            </Button>
            <Button
              variant={confirmando?.decision === 'aceptada' ? 'success' : 'danger'}
              icon={confirmando?.decision === 'aceptada' ? 'check' : 'close'}
              onClick={responder}
            >
              {confirmando?.decision === 'aceptada' ? 'Aceptar y reservar' : 'Rechazar solicitud'}
            </Button>
          </>
        }
      >
        {confirmando && (
          <div className="flex flex-col gap-space-md">
            {error && (
              <Alerta tono="error" titulo="No se pudo completar">
                {error}
              </Alerta>
            )}

            {(() => {
              const pub = repuestoDe(confirmando.solicitud)
              const comp = tecnicoPorId(confirmando.solicitud.compradorId)
              const libres = disponibles(pub)
              return (
                <>
                  <div className="flex items-start gap-space-md">
                    <Thumb categoriaId={pub?.categoriaId} imagenUrl={pub?.imagenUrl} size={44} />
                    <div className="min-w-0">
                      <p className="font-headline-sm text-headline-sm text-on-surface">
                        {pub?.nombre}
                      </p>
                      <p className="font-label-sm text-label-sm text-outline tnum">{pub?.sku}</p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-space-md border-t border-outline-variant pt-space-md">
                    <div>
                      <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        Comprador
                      </dt>
                      <dd className="font-body-md text-body-md">{comp?.nombreCorto}</dd>
                      <dd className="font-body-sm text-body-sm text-on-surface-variant">
                        {comp?.taller}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        Cantidad solicitada
                      </dt>
                      <dd className="font-currency-lg text-currency-lg tnum">
                        {confirmando.solicitud.cantidad}
                      </dd>
                      <dd className="font-body-sm text-body-sm text-on-surface-variant tnum">
                        {libres} disponibles ahora
                      </dd>
                    </div>
                  </dl>

                  {confirmando.solicitud.nota && (
                    <div className="bg-surface-container-low rounded-lg p-space-md">
                      <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        Nota del comprador
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                        {confirmando.solicitud.nota}
                      </p>
                    </div>
                  )}

                  {confirmando.decision === 'aceptada' ? (
                    <Alerta tono="aviso" titulo="Se reservarán las unidades">
                      Al aceptar, {confirmando.solicitud.cantidad}{' '}
                      {confirmando.solicitud.cantidad === 1 ? 'unidad' : 'unidades'} quedarán
                      reservadas y no podrán asignarse a otra solicitud. El inventario se
                      descontará cuando confirmes la entrega.
                    </Alerta>
                  ) : (
                    <Alerta tono="error" titulo="El comprador será notificado">
                      No se reservará ninguna unidad y el repuesto seguirá disponible para otros
                      técnicos.
                    </Alerta>
                  )}
                </>
              )
            })()}
          </div>
        )}
      </Modal>
    </>
  )
}
