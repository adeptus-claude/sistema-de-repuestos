import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useDemo } from '../context/DemoContext'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Icon,
  Input,
  PageHeader,
  Reputacion,
  Select,
} from '../components/ui'
import { coincide } from '../lib/busqueda'
import { bs, distanciaKm, distanciaTexto } from '../lib/format'

// Marcadores vectoriales: verde con stock, navy para el puesto propio, ámbar reservado.
function pin(color, propio = false) {
  return L.divIcon({
    className: '',
    html: `<span style="
      display:flex;align-items:center;justify-content:center;
      width:32px;height:32px;border-radius:9999px;
      background:${color};color:#fff;
      border:${propio ? '3px solid #ffffff' : '2px solid #ffffff'};
      box-shadow:0 2px 6px rgba(15,23,42,.35);
      font:700 12px/1 Inter,sans-serif;">${propio ? '★' : ''}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  })
}

const PIN_PROPIO = pin('#213145', true)
const PIN_STOCK = pin('#10b981')
const PIN_SIN_STOCK = pin('#737686')
const PIN_RESERVADO = pin('#f59e0b')

/** Reencuadra el mapa cuando cambian los resultados o la zona. */
function Encuadre({ puntos }) {
  const map = useMap()
  useEffect(() => {
    if (!puntos.length) return
    if (puntos.length === 1) {
      map.setView(puntos[0], 15, { animate: true })
      return
    }
    map.fitBounds(L.latLngBounds(puntos).pad(0.25), { animate: true })
  }, [map, puntos])
  return null
}

export default function MapaTecnicos() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const {
    usuario,
    usuarioId,
    tecnicos,
    publicaciones,
    zonas,
    zonaPorId,
    disponibles,
    estadoPublicacion,
  } = useDemo()

  const [zonaId, setZonaId] = useState('')
  const [consulta, setConsulta] = useState('')
  const [seleccionado, setSeleccionado] = useState(params.get('tecnico') || null)

  const puestos = useMemo(() => {
    const texto = consulta.trim()
    return tecnicos
      .filter((t) => t.estado === 'activo')
      .filter((t) => !zonaId || t.zonaId === zonaId)
      .map((t) => {
        const propias = publicaciones.filter(
          (p) => p.tecnicoId === t.id && p.estado === 'activa',
        )
        const coincidentes = texto
          ? propias.filter((p) =>
              coincide([p.nombre, p.sku, p.marca, ...p.modelos], texto),
            )
          : propias
        const unidades = coincidentes.reduce((a, p) => a + disponibles(p), 0)
        const reservadas = coincidentes.reduce((a, p) => a + p.cantidadReservada, 0)
        return {
          ...t,
          esPropio: t.id === usuarioId,
          km: distanciaKm(usuario?.coords, t.coords),
          coincidentes,
          unidades,
          reservadas,
        }
      })
      .filter((t) => (texto ? t.coincidentes.length > 0 || t.esPropio : true))
      .sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9))
  }, [tecnicos, publicaciones, zonaId, consulta, usuarioId, usuario, disponibles])

  const puntos = useMemo(() => puestos.map((p) => p.coords), [puestos])
  const activo = puestos.find((p) => p.id === seleccionado) || null

  const iconoDe = (p) => {
    if (p.esPropio) return PIN_PROPIO
    if (p.unidades > 0) return PIN_STOCK
    if (p.reservadas > 0) return PIN_RESERVADO
    return PIN_SIN_STOCK
  }

  return (
    <>
      <PageHeader
        titulo="Mapa de técnicos"
        descripcion="Ubica los puestos de trabajo de la red, consulta una zona específica y filtra por el repuesto que necesitas."
        acciones={
          <Button variant="secondary" icon="manage_search" onClick={() => navigate('/buscar')}>
            Ir al catálogo
          </Button>
        }
      />

      <Card>
        <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 xl:grid-cols-4 xl:items-end">
          <Field label="Repuesto o modelo" className="xl:col-span-2">
            <div className="relative flex items-center">
              <Icon
                name="search"
                size={18}
                className="absolute left-space-md text-outline pointer-events-none"
              />
              <Input
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                placeholder="Ej.: pantalla Galaxy S21"
                className="pl-10"
              />
            </div>
          </Field>
          <Field label="Zona geográfica">
            <Select value={zonaId} onChange={(e) => setZonaId(e.target.value)}>
              <option value="">Toda la red</option>
              {zonas.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-center gap-space-md flex-wrap pb-0.5">
            <span className="font-body-sm text-body-sm text-on-surface-variant tnum">
              {puestos.length} puesto{puestos.length === 1 ? '' : 's'}
            </span>
            {(zonaId || consulta) && (
              <Button
                variant="ghost"
                icon="filter_alt_off"
                onClick={() => {
                  setZonaId('')
                  setConsulta('')
                }}
              >
                Limpiar
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-space-md mt-space-md pt-space-md border-t border-outline-variant/60">
          {[
            { c: '#213145', t: 'Mi puesto' },
            { c: '#10b981', t: 'Con unidades disponibles' },
            { c: '#f59e0b', t: 'Solo unidades reservadas' },
            { c: '#737686', t: 'Sin coincidencias' },
          ].map((l) => (
            <span
              key={l.t}
              className="flex items-center gap-space-xs font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant"
            >
              <span
                className="w-3 h-3 rounded-full border-2 border-white shadow-sm"
                style={{ background: l.c }}
              />
              {l.t}
            </span>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <Card className="order-2 xl:order-1 xl:col-span-2 overflow-hidden" padded={false}>
          <div className="h-[380px] sm:h-[520px] w-full">
            <MapContainer
              center={usuario?.coords || [-17.3977, -66.1568]}
              zoom={13}
              scrollWheelZoom
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; Colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Encuadre puntos={puntos} />
              {puestos.map((p) => (
                <Marker
                  key={p.id}
                  position={p.coords}
                  icon={iconoDe(p)}
                  eventHandlers={{ click: () => setSeleccionado(p.id) }}
                >
                  <Popup>
                    <div style={{ minWidth: 200 }}>
                      <p className="font-headline-sm text-headline-sm text-on-surface">
                        {p.taller}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {p.nombreCorto}
                      </p>
                      <Reputacion reputacion={p.reputacion} />
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                        {p.direccion}
                      </p>
                      <p className="font-body-sm text-body-sm mt-1 tnum">
                        {distanciaTexto(p.km)} · {p.unidades} unidad
                        {p.unidades === 1 ? '' : 'es'} disponible
                        {p.unidades === 1 ? '' : 's'}
                      </p>
                      {!p.esPropio && (
                        <button
                          type="button"
                          onClick={() => setSeleccionado(p.id)}
                          className="mt-2 w-full h-8 rounded bg-primary-container text-on-primary font-label-md text-label-md interactivo hover:bg-primary"
                        >
                          Ver repuestos del puesto
                        </button>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </Card>

        <Card padded={false} className="order-1 xl:order-2 flex flex-col max-h-[520px]">
          <div className="px-space-lg py-space-md border-b border-outline-variant">
            <h2 className="font-headline-md text-headline-md text-on-surface">
              {activo ? 'Puesto seleccionado' : 'Puestos cercanos'}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {activo
                ? 'Repuestos publicados que coinciden con tu búsqueda.'
                : 'Ordenados por distancia a tu puesto de trabajo.'}
            </p>
          </div>

          {activo ? (
            <div className="flex flex-col overflow-y-auto">
              <div className="px-space-lg py-space-md border-b border-outline-variant">
                <div className="flex items-start justify-between gap-space-sm">
                  <div className="min-w-0">
                    <p className="font-headline-sm text-headline-sm text-on-surface">
                      {activo.taller}
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {activo.nombreCorto}
                    </p>
                    <Reputacion reputacion={activo.reputacion} className="mt-space-xs" />
                  </div>
                  <Button variant="ghost" icon="close" onClick={() => setSeleccionado(null)} />
                </div>
                <dl className="mt-space-sm flex flex-col gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
                  <div className="flex items-center gap-space-xs">
                    <Icon name="location_on" size={16} className="text-outline" />
                    {activo.direccion}
                  </div>
                  <div className="flex items-center gap-space-xs">
                    <Icon name="distance" size={16} className="text-outline" />
                    <span className="tnum">{distanciaTexto(activo.km)}</span>
                    <span className="text-outline">·</span>
                    {zonaPorId(activo.zonaId)?.nombre}
                  </div>
                  <div className="flex items-center gap-space-xs">
                    <Icon name="schedule" size={16} className="text-outline" />
                    {activo.horario}
                  </div>
                  {!activo.esPropio && (
                    <div className="flex items-center gap-space-xs">
                      <Icon name="call" size={16} className="text-outline" />
                      <span className="tnum">{activo.celular}</span>
                    </div>
                  )}
                </dl>
                <Button
                  variant="secondary"
                  icon="person"
                  className="mt-space-sm w-full"
                  onClick={() => navigate(`/tecnicos/${activo.id}`)}
                >
                  Ver perfil completo
                </Button>
              </div>

              {activo.coincidentes.length === 0 ? (
                <EmptyState
                  icon="inventory"
                  titulo="Sin repuestos publicados"
                  detalle="Este puesto no tiene publicaciones activas que coincidan."
                />
              ) : (
                <ul className="divide-y divide-outline-variant/60">
                  {activo.coincidentes.map((p) => {
                    const libres = disponibles(p)
                    const est = estadoPublicacion(p)
                    return (
                      <li
                        key={p.id}
                        className="px-space-lg py-space-md flex items-start justify-between gap-space-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-label-md text-label-md text-on-surface truncate">
                            {p.nombre}
                          </p>
                          <p className="font-label-sm text-label-sm text-outline tnum">{p.sku}</p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 tnum">
                            {bs(p.precio)} · {libres} disp.
                          </p>
                          <span className="inline-block mt-1">
                            <Badge tono={libres > 0 ? 'exito' : 'error'}>
                              {est === 'disponible'
                                ? 'Disponible'
                                : est === 'reservado'
                                  ? 'Reservado'
                                  : 'Agotado'}
                            </Badge>
                          </span>
                        </div>
                        <Button
                          variant="secondary"
                          icon="chevron_right"
                          onClick={() => navigate(`/repuesto/${p.id}`)}
                        />
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          ) : puestos.length === 0 ? (
            <EmptyState
              icon="location_off"
              titulo="Sin puestos en esta zona"
              detalle="Amplía la zona a toda la red o cambia el repuesto buscado."
            />
          ) : (
            <ul className="divide-y divide-outline-variant/60 overflow-y-auto">
              {puestos.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setSeleccionado(p.id)}
                    className="w-full text-left px-space-lg py-space-md hover:bg-surface-container-low transition-colors flex items-start gap-space-sm"
                  >
                    <span
                      className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white font-label-md border-2 border-white shadow-sm"
                      style={{
                        background: p.esPropio
                          ? '#213145'
                          : p.unidades > 0
                            ? '#10b981'
                            : p.reservadas > 0
                              ? '#f59e0b'
                              : '#737686',
                      }}
                    >
                      {p.esPropio ? '★' : p.unidades}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-space-xs">
                        <span className="font-label-md text-label-md text-on-surface truncate">
                          {p.taller}
                        </span>
                        {p.esPropio && <Badge tono="info">Tu puesto</Badge>}
                      </span>
                      <span className="block font-body-sm text-body-sm text-on-surface-variant truncate">
                        {zonaPorId(p.zonaId)?.nombre}
                      </span>
                      {!p.esPropio && <Reputacion reputacion={p.reputacion} className="mt-0.5" />}
                      <span className="block font-label-sm text-label-sm text-outline tnum mt-0.5">
                        {distanciaTexto(p.km)} · {p.unidades} unidad
                        {p.unidades === 1 ? '' : 'es'} disponible{p.unidades === 1 ? '' : 's'}
                      </span>
                    </span>
                    <Icon name="chevron_right" size={20} className="text-outline mt-1" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
