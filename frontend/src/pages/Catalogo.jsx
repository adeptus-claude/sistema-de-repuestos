import { useMemo, useState } from 'react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  FotoRepuesto,
  Icon,
  Input,
  PageHeader,
  Reputacion,
  Select,
} from '../components/ui'
import { coincide } from '../lib/busqueda'
import { bs, distanciaKm, distanciaTexto, tonoEstado } from '../lib/format'

const FILTROS_VACIOS = {
  q: '',
  categoriaId: '',
  marca: '',
  modelo: '',
  zonaId: '',
  soloDisponibles: true,
}

export default function Catalogo() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { key: navegacion } = useLocation()
  const tipoNavegacion = useNavigationType()
  const {
    usuario,
    usuarioId,
    publicaciones,
    categorias,
    marcas,
    modelos,
    zonas,
    tecnicoPorId,
    categoriaPorId,
    zonaPorId,
    disponibles,
    estadoPublicacion,
  } = useDemo()

  const [filtros, setFiltros] = useState({
    ...FILTROS_VACIOS,
    q: params.get('q') || '',
  })

  // El buscador de la barra superior navega a /buscar?q=... Si el catálogo ya
  // está abierto no se vuelve a montar, así que hay que releer `q`. Se compara
  // la navegación y no el texto para que repetir la misma búsqueda funcione.
  // REPLACE es la propia página guardando su búsqueda (ver `guardarBusqueda`):
  // releerla ahí podría borrar letras a quien escribe rápido.
  const [navegacionLeida, setNavegacionLeida] = useState(navegacion)
  if (navegacion !== navegacionLeida) {
    setNavegacionLeida(navegacion)
    if (tipoNavegacion !== 'REPLACE') setFiltros((f) => ({ ...f, q: params.get('q') || '' }))
  }

  // La dirección refleja la búsqueda actual, para que al recargar no vuelva la anterior.
  const guardarBusqueda = (q) => setParams(q ? { q } : {}, { replace: true })

  const [orden, setOrden] = useState('cercania')
  const [grilla] = useAutoAnimate()

  const set = (k, v) => {
    setFiltros((f) => ({ ...f, [k]: v, ...(k === 'marca' ? { modelo: '' } : {}) }))
    if (k === 'q') guardarBusqueda(v)
  }

  const limpiar = () => {
    setFiltros(FILTROS_VACIOS)
    guardarBusqueda('')
  }

  const resultados = useMemo(() => {
    const texto = filtros.q.trim()
    const lista = publicaciones
      .filter((p) => p.tecnicoId !== usuarioId) // el catálogo muestra repuestos de otros técnicos
      .filter((p) => p.estado === 'activa')
      .filter((p) => tecnicoPorId(p.tecnicoId)?.estado === 'activo')
      .filter((p) => {
        if (!texto) return true
        const categoria = categoriaPorId(p.categoriaId)?.nombre
        return coincide(
          [p.nombre, p.sku, p.marca, p.descripcion, ...p.modelos, categoria],
          texto,
        )
      })
      .filter((p) => !filtros.categoriaId || p.categoriaId === filtros.categoriaId)
      .filter((p) => !filtros.marca || p.marca === filtros.marca)
      .filter((p) => !filtros.modelo || p.modelos.includes(filtros.modelo))
      .filter((p) => !filtros.zonaId || tecnicoPorId(p.tecnicoId)?.zonaId === filtros.zonaId)
      .filter((p) => !filtros.soloDisponibles || disponibles(p) > 0)
      .map((p) => {
        const tec = tecnicoPorId(p.tecnicoId)
        return { ...p, tecnico: tec, km: distanciaKm(usuario?.coords, tec?.coords) }
      })

    const ordenar = {
      cercania: (a, b) => (a.km ?? 1e9) - (b.km ?? 1e9),
      precio_asc: (a, b) => a.precio - b.precio,
      precio_desc: (a, b) => b.precio - a.precio,
      stock: (a, b) => disponibles(b) - disponibles(a),
    }
    return [...lista].sort(ordenar[orden])
  }, [
    publicaciones,
    filtros,
    orden,
    usuarioId,
    usuario,
    tecnicoPorId,
    categoriaPorId,
    disponibles,
  ])

  const activos =
    Object.entries(filtros).filter(
      ([k, v]) => v && k !== 'soloDisponibles' && k !== 'q',
    ).length + (filtros.soloDisponibles ? 0 : 0)

  return (
    <>
      <PageHeader
        titulo="Buscar repuestos"
        descripcion="Catálogo de repuestos publicados por los técnicos de la red. El precio lo establece cada vendedor; la negociación y el pago son presenciales."
        acciones={
          <Button variant="secondary" icon="distance" onClick={() => navigate('/mapa')}>
            Ver en el mapa
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-space-md">
          <div className="relative flex items-center">
            <Icon
              name="search"
              size={20}
              className="absolute left-space-md text-outline pointer-events-none"
            />
            <Input
              value={filtros.q}
              onChange={(e) => set('q', e.target.value)}
              placeholder="Pantalla Galaxy A54, batería Redmi Note 12, pin de carga..."
              className="pl-10 h-10"
              aria-label="Buscar por nombre, marca o modelo"
            />
          </div>

          <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 xl:grid-cols-5">
            <Field label="Categoría">
              <Select
                value={filtros.categoriaId}
                onChange={(e) => set('categoriaId', e.target.value)}
              >
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Marca">
              <Select value={filtros.marca} onChange={(e) => set('marca', e.target.value)}>
                <option value="">Todas</option>
                {marcas.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Modelo compatible">
              <Select
                value={filtros.modelo}
                onChange={(e) => set('modelo', e.target.value)}
                disabled={!filtros.marca}
              >
                <option value="">{filtros.marca ? 'Todos' : 'Elige una marca'}</option>
                {(modelos[filtros.marca] || []).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Zona">
              <Select value={filtros.zonaId} onChange={(e) => set('zonaId', e.target.value)}>
                <option value="">Toda la red</option>
                {zonas.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Ordenar por">
              <Select value={orden} onChange={(e) => setOrden(e.target.value)}>
                <option value="cercania">Más cercano</option>
                <option value="precio_asc">Precio: menor a mayor</option>
                <option value="precio_desc">Precio: mayor a menor</option>
                <option value="stock">Mayor disponibilidad</option>
              </Select>
            </Field>
          </div>

          <div className="flex items-center justify-between gap-space-md flex-wrap pt-space-xs border-t border-outline-variant/60">
            <label className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                className="accent-[#2563eb]"
                checked={filtros.soloDisponibles}
                onChange={(e) => set('soloDisponibles', e.target.checked)}
              />
              Mostrar solo repuestos con unidades disponibles
            </label>
            <div className="flex items-center gap-space-md">
              <span className="font-body-sm text-body-sm text-on-surface-variant tnum">
                {resultados.length} resultado{resultados.length === 1 ? '' : 's'}
              </span>
              {(activos > 0 || filtros.q) && (
                <Button
                  variant="ghost"
                  icon="filter_alt_off"
                  onClick={limpiar}
                >
                  Limpiar filtros
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-space-sm">
        <button
          type="button"
          onClick={() => set('marca', '')}
          className={`flex flex-col items-center justify-center gap-space-xs py-space-md rounded-lg border interactivo ${
            !filtros.marca
              ? 'border-primary-container bg-surface-container-low text-primary'
              : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
          }`}
        >
          <Icon name="apps" size={22} />
          <span className="font-label-md text-label-md">Todas</span>
        </button>
        {marcas.map((m) => {
          // Mismo criterio que los resultados, para que los números cuadren.
          const n = publicaciones.filter(
            (p) =>
              p.marca === m &&
              p.estado === 'activa' &&
              p.tecnicoId !== usuarioId &&
              tecnicoPorId(p.tecnicoId)?.estado === 'activo' &&
              disponibles(p) > 0,
          ).length
          return (
            <button
              key={m}
              type="button"
              onClick={() => set('marca', m)}
              className={`flex flex-col items-center justify-center gap-space-xs py-space-md rounded-lg border interactivo ${
                filtros.marca === m
                  ? 'border-primary-container bg-surface-container-low text-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              <Icon name="smartphone" size={22} />
              <span className="font-label-md text-label-md">{m}</span>
              <span className="font-label-sm text-label-sm text-outline tnum">{n}</span>
            </button>
          )
        })}
      </div>

      {resultados.length === 0 ? (
        <Card>
          <EmptyState
            icon="search_off"
            titulo="Ningún repuesto coincide con la búsqueda"
            detalle="Prueba con menos filtros, otro modelo compatible o amplía la zona a toda la red."
            action={
              <Button variant="secondary" onClick={limpiar}>
                Limpiar filtros
              </Button>
            }
          />
        </Card>
      ) : (
        <div
          ref={grilla}
          className="grid grid-cols-1 gap-space-md sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
        >
          {resultados.map((p) => {
            const libres = disponibles(p)
            const est = estadoPublicacion(p)
            return (
              <Card
                key={p.id}
                padded={false}
                className="group flex flex-col overflow-hidden hover:border-primary-container/60 hover:shadow-level2 transition-all"
              >
                <div className="relative">
                  <FotoRepuesto
                    categoriaId={p.categoriaId}
                    imagenUrl={p.imagenUrl}
                    nombre={p.nombre}
                    className="h-44 border-b border-outline-variant/60"
                  />
                  <span className="absolute top-space-sm left-space-sm">
                    <Badge tono={tonoEstado(est)}>
                      {est === 'disponible'
                        ? 'Disponible'
                        : est === 'reservado'
                          ? 'Reservado'
                          : 'Agotado'}
                    </Badge>
                  </span>
                  {p.sku && (
                    <span className="absolute top-space-sm right-space-sm font-label-sm text-label-sm tnum bg-inverse-surface/85 text-inverse-on-surface px-1.5 py-0.5 rounded">
                      {p.sku}
                    </span>
                  )}
                </div>

                <div className="p-space-md flex flex-col gap-space-sm flex-1">
                  <p className="font-headline-sm text-headline-sm text-on-surface line-clamp-2 min-h-[2.75rem]">
                    {p.nombre}
                  </p>

                  <div className="flex flex-wrap gap-space-xs">
                    <Badge tono="neutro">{p.marca}</Badge>
                    {p.modelos.slice(0, 2).map((m) => (
                      <Badge key={m} tono="neutro">
                        {m}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex items-end justify-between gap-space-sm pt-space-xs border-t border-outline-variant/60">
                    <div>
                      <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        Precio
                      </p>
                      <p className="font-currency-lg text-currency-lg text-on-surface tnum flex items-center gap-space-xs">
                        {bs(p.precio)}
                        {p.precioNegociable && <Badge tono="info">Negociable</Badge>}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        Stock
                      </p>
                      <p className="font-currency-lg text-currency-lg text-on-surface tnum">
                        {libres}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto pt-space-sm border-t border-outline-variant/60 flex flex-col gap-space-xs">
                    <button
                      type="button"
                      onClick={() => navigate(`/tecnicos/${p.tecnicoId}`)}
                      className="font-label-md text-label-md text-on-surface flex items-center gap-space-xs truncate hover:text-primary hover:underline text-left"
                    >
                      <Icon name="store" size={16} className="text-primary shrink-0" />
                      {p.tecnico?.taller}
                    </button>
                    <Reputacion reputacion={tecnicoPorId(p.tecnicoId)?.reputacion} />
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs">
                      <Icon name="location_on" size={16} className="text-outline shrink-0" />
                      <span className="truncate">{zonaPorId(p.tecnico?.zonaId)?.nombre}</span>
                      <span className="text-outline">·</span>
                      <span className="tnum shrink-0">{distanciaTexto(p.km)}</span>
                    </p>
                  </div>
                </div>

                <div className="p-space-md pt-0 flex items-center gap-space-sm">
                  <Button
                    className="flex-1"
                    icon="visibility"
                    variant="secondary"
                    onClick={() => navigate(`/repuesto/${p.id}`)}
                  >
                    Detalle
                  </Button>
                  <Button
                    className="flex-1"
                    icon="add_shopping_cart"
                    disabled={libres === 0}
                    onClick={() => navigate(`/repuesto/${p.id}/solicitar`)}
                  >
                    Solicitar
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
