import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Estrellas,
  FotoRepuesto,
  Icon,
  PageHeader,
  Reputacion,
} from '../components/ui'
import { bs, distanciaKm, distanciaTexto, fechaHora } from '../lib/format'

function TarjetaReputacion({ tecnico }) {
  const { cargarCalificacionesTecnico } = useDemo()
  const [calificaciones, setCalificaciones] = useState(null)
  const total = tecnico.reputacion?.total || 0

  // Se recarga cuando cambia la cantidad (p. ej., justo después de calificar).
  useEffect(() => {
    let vigente = true
    cargarCalificacionesTecnico(tecnico.id).then((r) => {
      if (vigente) setCalificaciones(r.ok ? r.calificaciones : [])
    })
    return () => {
      vigente = false
    }
  }, [tecnico.id, total, cargarCalificacionesTecnico])

  return (
    <Card>
      <CardTitle icon="star" title="Reputación" />
      {total === 0 ? (
        <EmptyState
          icon="star_outline"
          titulo="Sin calificaciones todavía"
          detalle="Las calificaciones llegan después de cada compra o venta finalizada con otro técnico."
        />
      ) : (
        <div className="flex flex-col gap-space-lg">
          <div className="flex items-center gap-space-md">
            <span className="text-[2.5rem] leading-none font-semibold text-on-surface tnum">
              {tecnico.reputacion.promedio.toFixed(1)}
            </span>
            <div className="flex flex-col gap-0.5">
              <Estrellas valor={tecnico.reputacion.promedio} size={20} />
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                {total} {total === 1 ? 'calificación' : 'calificaciones'} de otros técnicos
              </span>
            </div>
          </div>

          {calificaciones === null ? (
            <p className="font-body-sm text-body-sm text-outline">Cargando comentarios...</p>
          ) : (
            <ul className="flex flex-col divide-y divide-outline-variant/60">
              {calificaciones.map((c) => (
                <li key={c.id} className="py-space-md first:pt-0 flex flex-col gap-space-xs">
                  <div className="flex items-center justify-between gap-space-sm flex-wrap">
                    <span className="flex items-center gap-space-sm">
                      <Estrellas valor={c.estrellas} size={16} />
                      <Badge tono="neutro">{c.comoVendedor ? 'Como vendedor' : 'Como comprador'}</Badge>
                    </span>
                    <span className="font-label-sm text-label-sm text-outline">
                      {fechaHora(c.creadaEn)}
                    </span>
                  </div>
                  {c.comentarioOculto ? (
                    <p className="font-body-sm text-body-sm text-outline italic">
                      Comentario ocultado por el administrador.
                    </p>
                  ) : (
                    c.comentario && (
                      <p className="font-body-md text-body-md text-on-surface whitespace-pre-line">
                        “{c.comentario}”
                      </p>
                    )
                  )}
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    <Link to={`/tecnicos/${c.autor.id}`} className="text-primary hover:underline">
                      {c.autor.nombreCorto}
                    </Link>{' '}
                    · {c.skuNombre}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}

export default function PerfilTecnico() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    usuario,
    usuarioId,
    tecnicoPorId,
    zonaPorId,
    publicaciones,
    disponibles,
    estadoPublicacion,
  } = useDemo()

  const tecnico = tecnicoPorId(id)
  const esPropio = id === usuarioId

  if (!tecnico) {
    return (
      <Card>
        <EmptyState
          icon="person_off"
          titulo="Técnico no encontrado"
          action={<Button onClick={() => navigate('/buscar')}>Volver al catálogo</Button>}
        />
      </Card>
    )
  }

  const km = distanciaKm(usuario?.coords, tecnico.coords)
  const activas = publicaciones.filter(
    (p) => p.tecnicoId === tecnico.id && p.estado === 'activa',
  )

  return (
    <>
      <PageHeader
        breadcrumb={
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant mb-space-xs">
            <Link to="/buscar" className="hover:underline text-primary">
              Buscar repuestos
            </Link>
            <Icon name="chevron_right" size={16} />
            <span className="truncate">{tecnico.taller}</span>
          </nav>
        }
        titulo={tecnico.taller}
        descripcion={
          <span className="flex items-center gap-space-sm flex-wrap">
            {tecnico.nombreCorto}
            <span className="text-outline">·</span>
            <Reputacion reputacion={tecnico.reputacion} />
          </span>
        }
        acciones={
          <>
            {esPropio && (
              <Button icon="edit" onClick={() => navigate('/perfil/editar')}>
                Editar perfil
              </Button>
            )}
            <Button
              variant="secondary"
              icon="distance"
              onClick={() => navigate(`/mapa?tecnico=${tecnico.id}`)}
            >
              Ver puesto en el mapa
            </Button>
          </>
        }
      />

      {esPropio && (
        <div>
          <Badge tono="info">Este es tu perfil</Badge>
        </div>
      )}

      {tecnico.estado === 'suspendido' && (
        <Card className="border-error">
          <p className="font-body-sm text-body-sm text-error flex items-center gap-space-xs">
            <Icon name="block" size={18} />
            Esta cuenta está suspendida. Sus publicaciones no aparecen en el catálogo.
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <div className="xl:col-span-2 flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="inventory_2" title={`Repuestos publicados (${activas.length})`} />
            {activas.length === 0 ? (
              <EmptyState
                icon="inventory"
                titulo="Sin publicaciones activas"
                detalle="Este técnico no tiene repuestos disponibles en este momento."
              />
            ) : (
              <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                {activas.map((p) => {
                  const libres = disponibles(p)
                  const est = estadoPublicacion(p)
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(esPropio ? `/inventario/${p.id}` : `/repuesto/${p.id}`)}
                      className="text-left rounded-lg border border-outline-variant/60 overflow-hidden hover:border-primary-container/60 hover:shadow-level2 interactivo flex flex-col"
                    >
                      <FotoRepuesto
                        categoriaId={p.categoriaId}
                        imagenUrl={p.imagenUrl}
                        nombre={p.nombre}
                        className="h-32 border-b border-outline-variant/60"
                      />
                      <div className="p-space-md flex flex-col gap-space-xs">
                        <p className="font-label-md text-label-md text-on-surface line-clamp-2">
                          {p.nombre}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="font-currency-md text-currency-md text-on-surface tnum flex items-center gap-space-xs">
                            {bs(p.precio)}
                            {p.precioNegociable && <Badge tono="info">Negociable</Badge>}
                          </span>
                          <Badge tono={libres > 0 ? 'exito' : 'error'}>
                            {est === 'disponible'
                              ? 'Disponible'
                              : est === 'reservado'
                                ? 'Reservado'
                                : 'Agotado'}
                          </Badge>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </Card>

          <TarjetaReputacion tecnico={tecnico} />
        </div>

        <div className="flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="store" title="Datos del taller" />
            <dl className="flex flex-col gap-space-md">
              <div className="flex items-start gap-space-xs">
                <Icon name="location_on" size={16} className="text-outline mt-0.5" />
                <div>
                  <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                    Dirección
                  </dt>
                  <dd className="font-body-md text-body-md text-on-surface">
                    {tecnico.direccion}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-space-xs">
                <Icon name="map" size={16} className="text-outline mt-0.5" />
                <div>
                  <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                    Zona
                  </dt>
                  <dd className="font-body-md text-body-md text-on-surface">
                    {zonaPorId(tecnico.zonaId)?.nombre} · <span className="tnum">{distanciaTexto(km)}</span>
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-space-xs">
                <Icon name="schedule" size={16} className="text-outline mt-0.5" />
                <div>
                  <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                    Horario
                  </dt>
                  <dd className="font-body-md text-body-md text-on-surface">{tecnico.horario}</dd>
                </div>
              </div>
              <div className="flex items-start gap-space-xs">
                <Icon name="call" size={16} className="text-outline mt-0.5" />
                <div>
                  <dt className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                    Celular
                  </dt>
                  <dd className="font-body-md text-body-md text-on-surface tnum">
                    {tecnico.celular}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          {!esPropio && (
            <Card className="bg-surface-container-low">
              <p className="font-body-sm text-body-sm text-on-surface-variant flex items-start gap-space-sm">
                <Icon name="handshake" size={18} className="text-primary mt-0.5 shrink-0" />
                <span>
                  Puedes llamar directamente para coordinar, o enviar una solicitud de compra desde
                  cualquiera de sus publicaciones.
                </span>
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
