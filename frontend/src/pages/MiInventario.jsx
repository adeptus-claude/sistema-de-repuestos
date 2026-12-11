import { useMemo, useRef, useState } from 'react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useNavigate } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Input,
  Modal,
  PageHeader,
  Select,
  Stat,
  Table,
  Td,
  Thumb,
  Tr,
} from '../components/ui'
import { coincide } from '../lib/busqueda'
import { bs, tonoEstado } from '../lib/format'
import { sinMovimiento } from '../lib/movimiento'

const ETIQUETA_ESTADO = {
  disponible: 'Disponible',
  reservado: 'Reservado',
  agotado: 'Agotado',
  inactivo: 'Inactivo',
}

export default function MiInventario() {
  const navigate = useNavigate()
  const {
    usuarioId,
    publicaciones,
    categorias,
    solicitudes,
    categoriaPorId,
    disponibles,
    estadoPublicacion,
    alternarEstadoPublicacion,
    actualizarPublicacion,
  } = useDemo()

  const [q, setQ] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [estado, setEstado] = useState('')
  const [editandoStock, setEditandoStock] = useState(null)
  const [nuevaCantidad, setNuevaCantidad] = useState(0)
  const [cuerpo] = useAutoAnimate()
  const seccionLista = useRef(null)

  const mias = useMemo(
    () => publicaciones.filter((p) => p.tecnicoId === usuarioId),
    [publicaciones, usuarioId],
  )

  const lista = useMemo(() => {
    const texto = q.trim()
    return mias
      .filter((p) =>
        texto ? coincide([p.nombre, p.sku, p.marca, ...p.modelos], texto) : true,
      )
      .filter((p) => !categoriaId || p.categoriaId === categoriaId)
      .filter((p) => {
        if (!estado) return true
        if (estado === 'con_disponibles') return disponibles(p) > 0
        if (estado === 'con_reservadas') return p.cantidadReservada > 0
        return estadoPublicacion(p) === estado
      })
  }, [mias, q, categoriaId, estado, estadoPublicacion, disponibles])

  const unidades = mias.reduce((a, p) => a + disponibles(p), 0)
  const reservadas = mias.reduce((a, p) => a + p.cantidadReservada, 0)
  const valor = mias.reduce((a, p) => a + disponibles(p) * p.precio, 0)

  // Los cuadros de cantidades llevan a la lista con las publicaciones que suman.
  const verLista = (nuevoEstado) => {
    setQ('')
    setCategoriaId('')
    setEstado(nuevoEstado)
    seccionLista.current?.scrollIntoView({
      behavior: sinMovimiento() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const abrirStock = (p) => {
    setEditandoStock(p)
    setNuevaCantidad(p.cantidadTotal)
  }

  const guardarStock = () => {
    const n = Number(nuevaCantidad)
    if (Number.isNaN(n) || n < editandoStock.cantidadReservada) return
    actualizarPublicacion(editandoStock.id, { cantidadTotal: n })
    setEditandoStock(null)
  }

  return (
    <>
      <PageHeader
        titulo="Mi inventario"
        descripcion="Administra los repuestos que publicas para la red. Las unidades reservadas quedan comprometidas hasta que confirmes la entrega."
        acciones={
          <Button icon="add_circle" onClick={() => navigate('/inventario/nuevo')}>
            Registrar repuesto
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon="inventory_2"
          etiqueta="Publicaciones"
          valor={mias.length}
          onClick={() => verLista('')}
        />
        <Stat
          icon="check_circle"
          etiqueta="Unidades disponibles"
          valor={unidades}
          tono="exito"
          onClick={() => verLista('con_disponibles')}
        />
        <Stat
          icon="lock_clock"
          etiqueta="Unidades reservadas"
          valor={reservadas}
          tono="aviso"
          onClick={() => verLista('con_reservadas')}
        />
        <Stat
          icon="savings"
          etiqueta="Valor publicado"
          valor={bs(valor)}
          hint="Según precios publicados"
        />
      </div>

      <div ref={seccionLista} className="scroll-mt-20">
        <Card padded={false}>
          <div className="p-space-lg flex flex-col gap-space-md border-b border-outline-variant">
            <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative flex items-center xl:col-span-2">
                <Icon
                  name="search"
                  size={18}
                  className="absolute left-space-md text-outline pointer-events-none"
                />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar en mi inventario..."
                  className="pl-10"
                  aria-label="Buscar en mi inventario"
                />
              </div>
              <Select
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
                aria-label="Filtrar por categoría"
              >
                <option value="">Todas las categorías</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Select>
              <Select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                <option value="disponible">Disponible</option>
                <option value="reservado">Reservado</option>
                <option value="agotado">Agotado</option>
                <option value="inactivo">Inactivo</option>
                <option value="con_disponibles">Con unidades disponibles</option>
                <option value="con_reservadas">Con unidades reservadas</option>
              </Select>
            </div>
          </div>

          {lista.length === 0 ? (
            <EmptyState
              icon="inventory_2"
              titulo={mias.length === 0 ? 'Tu inventario está vacío' : 'Sin resultados'}
              detalle={
                mias.length === 0
                  ? 'Registra tu primer repuesto para que los demás técnicos puedan encontrarlo en el catálogo.'
                  : 'Ningún repuesto coincide con los filtros aplicados.'
              }
              action={
                mias.length === 0 ? (
                  <Button icon="add_circle" onClick={() => navigate('/inventario/nuevo')}>
                    Registrar repuesto
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQ('')
                      setCategoriaId('')
                      setEstado('')
                    }}
                  >
                    Limpiar filtros
                  </Button>
                )
              }
            />
          ) : (
            <Table
              bodyRef={cuerpo}
              columnas={[
                { label: 'Repuesto' },
                { label: 'Categoría' },
                { label: 'Compatibilidad' },
                { label: 'Total', align: 'right' },
                { label: 'Reserv.', align: 'right' },
                { label: 'Disp.', align: 'right' },
                { label: 'Precio', align: 'right' },
                { label: 'Estado' },
                { label: 'Acciones', align: 'right' },
              ]}
            >
              {lista.map((p) => {
                const est = estadoPublicacion(p)
                const solicitudesAbiertas = solicitudes.filter(
                  (s) =>
                    s.publicacionId === p.id &&
                    ['pendiente', 'aceptada'].includes(s.estado) &&
                    s.entrega !== 'finalizada',
                ).length
                return (
                  <Tr key={p.id}>
                    <Td>
                      <span className="flex items-center gap-space-sm">
                        <Thumb categoriaId={p.categoriaId} imagenUrl={p.imagenUrl} size={36} />
                        <span className="min-w-0">
                          <span className="block font-label-md text-label-md truncate max-w-[14rem]">
                            {p.nombre}
                          </span>
                          <span className="block font-label-sm text-label-sm text-outline tnum">
                            {p.sku}
                          </span>
                        </span>
                      </span>
                    </Td>
                    <Td>
                      <span className="block whitespace-normal font-body-sm text-body-sm text-on-surface-variant">
                        {categoriaPorId(p.categoriaId)?.nombre}
                      </span>
                    </Td>
                    <Td>
                      <span className="block whitespace-normal font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                        {p.marca} · {p.modelos.join(', ')}
                      </span>
                    </Td>
                    <Td align="right" className="tnum">
                      {p.cantidadTotal}
                    </Td>
                    <Td align="right" className="tnum text-[#92400e]">
                      {p.cantidadReservada}
                    </Td>
                    <Td align="right" className="tnum font-semibold">
                      {disponibles(p)}
                    </Td>
                    <Td align="right" className="tnum font-currency-md text-currency-md">
                      {bs(p.precio)}
                    </Td>
                    <Td>
                      <Badge tono={tonoEstado(est)}>{ETIQUETA_ESTADO[est]}</Badge>
                      {solicitudesAbiertas > 0 && (
                        <span className="block font-label-sm text-label-sm text-outline mt-1 tnum">
                          {solicitudesAbiertas} solicitud{solicitudesAbiertas === 1 ? '' : 'es'} en
                          curso
                        </span>
                      )}
                    </Td>
                    <Td align="right">
                      <span className="flex items-center justify-end gap-space-xs">
                        <Button
                          variant="ghost"
                          icon="tune"
                          title="Actualizar cantidad"
                          onClick={() => abrirStock(p)}
                        />
                        <Button
                          variant="ghost"
                          icon="edit"
                          title="Editar publicación"
                          onClick={() => navigate(`/inventario/${p.id}/editar`)}
                        />
                        <Button
                          variant="ghost"
                          icon={p.estado === 'activa' ? 'visibility_off' : 'visibility'}
                          title={p.estado === 'activa' ? 'Desactivar' : 'Reactivar'}
                          onClick={() => alternarEstadoPublicacion(p.id)}
                        />
                      </span>
                    </Td>
                  </Tr>
                )
              })}
            </Table>
          )}
        </Card>
      </div>

      <Modal
        abierto={!!editandoStock}
        onClose={() => setEditandoStock(null)}
        titulo="Actualizar cantidad disponible"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditandoStock(null)}>
              Cancelar
            </Button>
            <Button icon="save" onClick={guardarStock}>
              Guardar cantidad
            </Button>
          </>
        }
      >
        {editandoStock && (
          <div className="flex flex-col gap-space-md">
            <div className="flex items-start gap-space-md">
              <Thumb categoriaId={editandoStock.categoriaId} imagenUrl={editandoStock.imagenUrl} size={44} />
              <div>
                <p className="font-headline-sm text-headline-sm text-on-surface">
                  {editandoStock.nombre}
                </p>
                <p className="font-label-sm text-label-sm text-outline tnum">{editandoStock.sku}</p>
              </div>
            </div>

            <label className="flex flex-col gap-space-xs">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Cantidad total en el puesto
              </span>
              <Input
                type="number"
                min={editandoStock.cantidadReservada}
                value={nuevaCantidad}
                onChange={(e) => setNuevaCantidad(e.target.value)}
                className="tnum"
              />
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                No puede ser menor que las {editandoStock.cantidadReservada} unidades ya reservadas.
              </span>
            </label>

            <div className="bg-surface-container-low rounded-lg p-space-md font-body-sm text-body-sm text-on-surface-variant flex items-start gap-space-sm">
              <Icon name="info" size={18} className="text-primary mt-0.5 shrink-0" />
              <span>
                Quedarían{' '}
                <strong className="tnum text-on-surface">
                  {Math.max(0, Number(nuevaCantidad) - editandoStock.cantidadReservada)}
                </strong>{' '}
                unidades disponibles para nuevas solicitudes.
              </span>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
