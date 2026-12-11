import { useDemo } from '../../context/DemoContext'
import { Badge, Button, EmptyState, PageHeader, Table, Td, Thumb, Tr } from '../../components/ui'
import { useRefresco } from '../../lib/refresco'
import { bs } from '../../lib/format'

const COLUMNAS = [
  { label: 'Repuesto' },
  { label: 'Técnico' },
  { label: 'Precio', align: 'right' },
  { label: 'Stock', align: 'right' },
  { label: 'Estado' },
  { label: '', key: 'acciones' },
]

export default function AdminPublicaciones() {
  const { adminPublicaciones, cargarAdminPublicaciones, alternarEstadoPublicacionAdmin } =
    useDemo()

  useRefresco(cargarAdminPublicaciones)

  const cambiarEstado = (p) => {
    if (
      p.estado === 'activa' &&
      !window.confirm(`¿Desactivar "${p.nombre}"? Saldrá del catálogo y su dueño recibirá un aviso.`)
    )
      return
    alternarEstadoPublicacionAdmin(p.id)
  }

  return (
    <>
      <PageHeader
        titulo="Publicaciones"
        descripcion="Supervisa el inventario publicado por toda la red. Puedes desactivar cualquier publicación."
      />

      {adminPublicaciones.length === 0 ? (
        <EmptyState icon="inventory_2" titulo="Sin publicaciones" />
      ) : (
        <Table columnas={COLUMNAS}>
          {adminPublicaciones.map((p) => (
            <Tr key={p.id}>
              <Td>
                <span className="flex items-center gap-space-sm">
                  <Thumb categoriaId={p.categoriaId} imagenUrl={p.imagenUrl} size={32} />
                  <span>
                    <span className="block font-label-md text-label-md text-on-surface truncate max-w-[16rem]">
                      {p.nombre}
                    </span>
                    <span className="block font-label-sm text-label-sm text-outline tnum">
                      {p.sku}
                    </span>
                  </span>
                </span>
              </Td>
              <Td>{p.tecnico?.taller}</Td>
              <Td align="right" className="tnum">
                {bs(p.precio)}
              </Td>
              <Td align="right" className="tnum">
                {p.disponibles}
              </Td>
              <Td>
                <Badge tono={p.estado === 'activa' ? 'exito' : 'neutro'}>
                  {p.estado === 'activa' ? 'Activa' : 'Inactiva'}
                </Badge>
              </Td>
              <Td align="right">
                <Button
                  variant={p.estado === 'activa' ? 'danger' : 'secondary'}
                  icon={p.estado === 'activa' ? 'visibility_off' : 'visibility'}
                  onClick={() => cambiarEstado(p)}
                >
                  {p.estado === 'activa' ? 'Desactivar' : 'Reactivar'}
                </Button>
              </Td>
            </Tr>
          ))}
        </Table>
      )}
    </>
  )
}
