import { useEffect } from 'react'
import { useDemo } from '../../context/DemoContext'
import { Badge, EmptyState, PageHeader, Table, Td, Tr } from '../../components/ui'
import { codigoSolicitud, ETIQUETA_SOLICITUD, fechaHora, tonoEstado } from '../../lib/format'

const COLUMNAS = [
  { label: 'Código' },
  { label: 'Repuesto' },
  { label: 'Comprador' },
  { label: 'Vendedor' },
  { label: 'Cantidad', align: 'right' },
  { label: 'Estado' },
  { label: 'Fecha' },
]

export default function AdminSolicitudes() {
  const { adminSolicitudes, cargarAdminSolicitudes } = useDemo()

  useEffect(() => {
    cargarAdminSolicitudes()
  }, [cargarAdminSolicitudes])

  return (
    <>
      <PageHeader
        titulo="Solicitudes"
        descripcion="Todas las solicitudes de compra registradas en el sistema, de solo lectura."
      />

      {adminSolicitudes.length === 0 ? (
        <EmptyState icon="swap_horiz" titulo="Sin solicitudes" />
      ) : (
        <Table columnas={COLUMNAS}>
          {adminSolicitudes.map((s) => (
            <Tr key={s.id}>
              <Td className="tnum font-label-md text-label-md whitespace-nowrap">
                {codigoSolicitud(s)}
              </Td>
              <Td>
                <span className="block truncate max-w-[14rem]">{s.publicacion?.nombre}</span>
                <span className="block font-label-sm text-label-sm text-outline tnum">
                  {s.publicacion?.sku}
                </span>
              </Td>
              <Td>{s.comprador?.taller}</Td>
              <Td>{s.vendedor?.taller}</Td>
              <Td align="right" className="tnum">
                {s.cantidad}
              </Td>
              <Td>
                <Badge tono={tonoEstado(s.estado)}>{ETIQUETA_SOLICITUD[s.estado]}</Badge>
              </Td>
              <Td className="tnum">{fechaHora(s.creadaEn)}</Td>
            </Tr>
          ))}
        </Table>
      )}
    </>
  )
}
