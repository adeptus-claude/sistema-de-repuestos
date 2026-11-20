import { useEffect } from 'react'
import { useDemo } from '../../context/DemoContext'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Reputacion,
  Table,
  Td,
  Tr,
} from '../../components/ui'

const COLUMNAS = [
  { label: 'Técnico' },
  { label: 'Correo' },
  { label: 'Taller' },
  { label: 'Zona' },
  { label: 'Reputación' },
  { label: 'Estado' },
  { label: '', key: 'acciones' },
]

export default function AdminTecnicos() {
  const { adminTecnicos, cargarAdminTecnicos, suspenderTecnico, zonaPorId } = useDemo()

  useEffect(() => {
    cargarAdminTecnicos()
  }, [cargarAdminTecnicos])

  return (
    <>
      <PageHeader
        titulo="Técnicos"
        descripcion="Gestiona las cuentas de la red. Suspender una cuenta impide iniciar sesión y oculta sus publicaciones del catálogo."
      />

      {adminTecnicos.length === 0 ? (
        <EmptyState icon="group_off" titulo="Sin técnicos registrados" />
      ) : (
        <Table columnas={COLUMNAS}>
          {adminTecnicos.map((t) => (
            <Tr key={t.id}>
              <Td>
                <p className="font-label-md text-label-md text-on-surface">{t.nombreCorto}</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{t.taller}</p>
              </Td>
              <Td>{t.correo}</Td>
              <Td>{t.taller}</Td>
              <Td>{zonaPorId(t.zonaId)?.nombre || '—'}</Td>
              <Td>
                <Reputacion reputacion={t.reputacion} />
              </Td>
              <Td>
                <Badge tono={t.estado === 'activo' ? 'exito' : 'error'}>
                  {t.estado === 'activo' ? 'Activo' : 'Suspendido'}
                </Badge>
              </Td>
              <Td align="right">
                <Button
                  variant={t.estado === 'activo' ? 'danger' : 'secondary'}
                  icon={t.estado === 'activo' ? 'block' : 'check_circle'}
                  onClick={() => suspenderTecnico(t.id)}
                >
                  {t.estado === 'activo' ? 'Suspender' : 'Reactivar'}
                </Button>
              </Td>
            </Tr>
          ))}
        </Table>
      )}
    </>
  )
}
