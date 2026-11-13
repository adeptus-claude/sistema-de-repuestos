import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  PageHeader,
  Stat,
  Table,
  Td,
  Thumb,
  Tr,
} from '../components/ui'
import { bs, ETIQUETA_ENTREGA, ETIQUETA_OPERACION, fechaHora, tonoEstado } from '../lib/format'

export default function Operaciones() {
  const navigate = useNavigate()
  const { usuarioId, operaciones, publicacionPorId, tecnicoPorId } = useDemo()
  const [pestania, setPestania] = useState('todas')

  const compras = useMemo(
    () => operaciones.filter((o) => o.compradorId === usuarioId),
    [operaciones, usuarioId],
  )
  const ventas = useMemo(
    () => operaciones.filter((o) => o.vendedorId === usuarioId),
    [operaciones, usuarioId],
  )

  const lista = useMemo(() => {
    const base =
      pestania === 'compras' ? compras : pestania === 'ventas' ? ventas : [...compras, ...ventas]
    return [...base].sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
  }, [pestania, compras, ventas])

  const totalComprado = compras
    .filter((o) => o.estado === 'finalizada')
    .reduce((a, o) => a + o.cantidad * o.precioPublicado, 0)
  const totalVendido = ventas
    .filter((o) => o.estado === 'finalizada')
    .reduce((a, o) => a + o.cantidad * o.precioPublicado, 0)

  const PESTANIAS = [
    { id: 'todas', label: 'Historial completo', n: compras.length + ventas.length },
    { id: 'compras', label: 'Compras', n: compras.length },
    { id: 'ventas', label: 'Ventas', n: ventas.length },
  ]

  return (
    <>
      <PageHeader
        titulo="Mis operaciones"
        descripcion="Historial de compras y ventas concretadas. Una operación se registra cuando el vendedor confirma la entrega."
      />

      <div className="grid gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon="shopping_cart" etiqueta="Compras" valor={compras.length} />
        <Stat icon="sell" etiqueta="Ventas" valor={ventas.length} tono="exito" />
        <Stat
          icon="payments"
          etiqueta="Total comprado"
          valor={bs(totalComprado)}
          hint="Según precios publicados"
        />
        <Stat
          icon="savings"
          etiqueta="Total vendido"
          valor={bs(totalVendido)}
          hint="Según precios publicados"
        />
      </div>

      <Card padded={false}>
        <div className="flex items-center gap-space-xs px-space-lg pt-space-md border-b border-outline-variant flex-wrap">
          {PESTANIAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPestania(p.id)}
              className={`flex items-center gap-space-xs px-space-md h-10 font-label-md text-label-md border-b-2 -mb-px transition-colors ${
                pestania === p.id
                  ? 'border-primary-container text-primary'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {p.label}
              <span className="font-label-sm text-label-sm text-outline tnum">({p.n})</span>
            </button>
          ))}
        </div>

        {lista.length === 0 ? (
          <EmptyState
            icon="receipt_long"
            titulo="Sin operaciones registradas"
            detalle="Cuando una entrega sea confirmada, la operación aparecerá en este historial."
            action={
              <Button icon="manage_search" onClick={() => navigate('/buscar')}>
                Buscar repuestos
              </Button>
            }
          />
        ) : (
          <Table
            columnas={[
              { label: 'Código' },
              { label: 'Repuesto' },
              { label: 'Rol' },
              { label: 'Contraparte' },
              { label: 'Cant.', align: 'right' },
              { label: 'Total ref.', align: 'right' },
              { label: 'Entrega' },
              { label: 'Estado' },
              { label: '' },
            ]}
          >
            {lista.map((o) => {
              const pub = publicacionPorId(o.publicacionId)
              const soyVendedor = o.vendedorId === usuarioId
              const otro = tecnicoPorId(soyVendedor ? o.compradorId : o.vendedorId)
              return (
                <Tr key={o.id} onClick={() => navigate(`/operaciones/${o.id}`)}>
                  <Td>
                    <span className="font-label-md text-label-md tnum">{o.id}</span>
                    <span className="block font-label-sm text-label-sm text-outline">
                      {fechaHora(o.fecha)}
                    </span>
                  </Td>
                  <Td>
                    <span className="flex items-center gap-space-sm">
                      <Thumb categoriaId={pub?.categoriaId} size={36} />
                      <span className="block font-label-md text-label-md truncate max-w-[14rem]">
                        {o.skuNombre}
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <Badge tono={soyVendedor ? 'info' : 'neutro'}>
                      {soyVendedor ? 'Venta' : 'Compra'}
                    </Badge>
                  </Td>
                  <Td>
                    <span className="block font-body-sm text-body-sm">{otro?.nombreCorto}</span>
                    <span className="block font-label-sm text-label-sm text-outline">
                      {otro?.taller}
                    </span>
                  </Td>
                  <Td align="right" className="tnum font-semibold">
                    {o.cantidad}
                  </Td>
                  <Td align="right" className="tnum font-currency-md text-currency-md">
                    {bs(o.cantidad * o.precioPublicado)}
                  </Td>
                  <Td>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {ETIQUETA_ENTREGA[o.modalidadEntrega]}
                    </span>
                  </Td>
                  <Td>
                    <Badge tono={tonoEstado(o.estado)}>{ETIQUETA_OPERACION[o.estado]}</Badge>
                  </Td>
                  <Td align="right">
                    <Icon name="chevron_right" size={20} className="text-outline" />
                  </Td>
                </Tr>
              )
            })}
          </Table>
        )}
      </Card>
    </>
  )
}
