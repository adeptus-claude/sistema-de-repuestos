import { useEffect } from 'react'
import { useDemo } from '../../context/DemoContext'
import { EmptyState, PageHeader, Table, Td, Tr } from '../../components/ui'
import { bs, codigoOperacion, ETIQUETA_ENTREGA, fechaHora } from '../../lib/format'

const COLUMNAS = [
  { label: 'Código' },
  { label: 'Repuesto' },
  { label: 'Comprador' },
  { label: 'Vendedor' },
  { label: 'Cantidad', align: 'right' },
  { label: 'Valor', align: 'right' },
  { label: 'Modalidad' },
  { label: 'Fecha' },
]

export default function AdminOperaciones() {
  const { adminOperaciones, cargarAdminOperaciones } = useDemo()

  useEffect(() => {
    cargarAdminOperaciones()
  }, [cargarAdminOperaciones])

  return (
    <>
      <PageHeader
        titulo="Operaciones"
        descripcion="Historial completo de entregas confirmadas en el sistema, de solo lectura."
      />

      {adminOperaciones.length === 0 ? (
        <EmptyState icon="receipt_long" titulo="Sin operaciones" />
      ) : (
        <Table columnas={COLUMNAS}>
          {adminOperaciones.map((o) => (
            <Tr key={o.id}>
              <Td className="tnum font-label-md text-label-md whitespace-nowrap">
                {codigoOperacion(o)}
              </Td>
              <Td className="truncate max-w-[14rem]">{o.skuNombre}</Td>
              <Td>{o.comprador?.taller}</Td>
              <Td>{o.vendedor?.taller}</Td>
              <Td align="right" className="tnum">
                {o.cantidad}
              </Td>
              <Td align="right" className="tnum">
                {bs(o.cantidad * o.precioPublicado)}
              </Td>
              <Td>{ETIQUETA_ENTREGA[o.modalidadEntrega]}</Td>
              <Td className="tnum">{fechaHora(o.fecha)}</Td>
            </Tr>
          ))}
        </Table>
      )}
    </>
  )
}
