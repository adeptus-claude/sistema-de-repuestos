import { useMemo, useState } from 'react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
  Select,
  Thumb,
} from '../components/ui'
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
  const [params] = useSearchParams()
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
  const [orden, setOrden] = useState('cercania')
  const [grilla] = useAutoAnimate()

  const set = (k, v) =>
    setFiltros((f) => ({ ...f, [k]: v, ...(k === 'marca' ? { modelo: '' } : {}) }))

  const resultados = useMemo(() => {
    const texto = filtros.q.trim().toLowerCase()
    const lista = publicaciones
      .filter((p) => p.tecnicoId !== usuarioId) // el catálogo muestra repuestos de otros técnicos
      .filter((p) => p.estado === 'activa')
      .filter((p) => tecnicoPorId(p.tecnicoId)?.estado === 'activo')
      .filter((p) => {
        if (!texto) return true
        const campos = [
          p.nombre,
          p.sku,
          p.marca,
          p.descripcion,
          ...p.modelos,
          categoriaPorId(p.categoriaId)?.nombre || '',
        ]
          .join(' ')
          .toLowerCase()
        return campos.includes(texto)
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

          <div className="grid gap-space-md sm:grid-cols-2 xl:grid-cols-5">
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
                  onClick={() => setFiltros(FILTROS_VACIOS)}
                >
                  Limpiar filtros
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {resultados.length === 0 ? (
        <Card>
          <EmptyState
            icon="search_off"
            titulo="Ningún repuesto coincide con la búsqueda"
            detalle="Prueba con menos filtros, otro modelo compatible o amplía la zona a toda la red."
            action={
              <Button variant="secondary" onClick={() => setFiltros(FILTROS_VACIOS)}>
                Limpiar filtros
              </Button>
            }
          />
        </Card>
      ) : (
        <div
          ref={grilla}
          className="grid gap-space-md sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
        >
          {resultados.map((p) => {
            const libres = disponibles(p)
            const est = estadoPublicacion(p)
            return (
              <Card
                key={p.id}
                padded={false}
                className="flex flex-col hover:border-primary-container/60 transition-colors"
              >
                <div className="p-space-md flex items-start gap-space-md border-b border-outline-variant/60">
                  <Thumb categoriaId={p.categoriaId} size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="font-headline-sm text-headline-sm text-on-surface line-clamp-2">
                      {p.nombre}
                    </p>
                    <p className="font-label-sm text-label-sm text-outline tnum mt-0.5">{p.sku}</p>
                  </div>
                  <Badge tono={tonoEstado(est)}>
                    {est === 'disponible' ? 'Disponible' : est === 'reservado' ? 'Reservado' : 'Agotado'}
                  </Badge>
                </div>

                <div className="p-space-md flex flex-col gap-space-sm flex-1">
                  <div className="flex flex-wrap gap-space-xs">
                    <Badge tono="neutro">{p.marca}</Badge>
                    {p.modelos.map((m) => (
                      <Badge key={m} tono="neutro">
                        {m}
                      </Badge>
                    ))}
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
                    {p.descripcion}
                  </p>

                  <div className="flex items-center justify-between gap-space-sm pt-space-xs">
                    <div>
                      <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        Precio publicado
                      </p>
                      <p className="font-currency-lg text-currency-lg text-on-surface tnum">
                        {bs(p.precio)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        Disponibles
                      </p>
                      <p className="font-currency-lg text-currency-lg text-on-surface tnum">
                        {libres}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto pt-space-sm border-t border-outline-variant/60 flex flex-col gap-space-xs">
                    <p className="font-label-md text-label-md text-on-surface flex items-center gap-space-xs">
                      <Icon name="store" size={16} className="text-primary" />
                      {p.tecnico?.taller}
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs">
                      <Icon name="location_on" size={16} className="text-outline" />
                      {zonaPorId(p.tecnico?.zonaId)?.nombre}
                      <span className="text-outline">·</span>
                      <span className="tnum">{distanciaTexto(p.km)}</span>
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
                    Ver detalle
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
