import { useCallback, useState } from 'react'
import { useDemo } from '../../context/DemoContext'
import { Alerta, Card, PageHeader, Stat } from '../../components/ui'
import { bs } from '../../lib/format'
import { useRefresco } from '../../lib/refresco'

export default function AdminReportes() {
  const { reportes, cargarReportes } = useDemo()
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const r = await cargarReportes()
    setError(r.ok ? '' : r.error || 'No se pudieron cargar los reportes.')
  }, [cargarReportes])
  useRefresco(cargar)

  // Si falla una actualización pero ya hay datos, se siguen mostrando.
  if (error && !reportes) {
    return (
      <>
        <PageHeader titulo="Reportes" />
        <Alerta tono="error" titulo="No se pudieron cargar los reportes">
          {error}
        </Alerta>
      </>
    )
  }

  if (!reportes) {
    return (
      <>
        <PageHeader titulo="Reportes" />
        <p className="font-body-md text-body-md text-on-surface-variant">Cargando…</p>
      </>
    )
  }

  return (
    <>
      <PageHeader
        titulo="Reportes"
        descripcion="Estado general de la red de técnicos, el inventario y las operaciones."
      />

      <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon="group"
          etiqueta="Técnicos activos"
          valor={reportes.tecnicosActivos}
          hint={`${reportes.tecnicosSuspendidos} suspendido(s)`}
        />
        <Stat
          icon="inventory_2"
          etiqueta="Publicaciones activas"
          valor={reportes.publicacionesActivas}
          hint={`${reportes.publicacionesInactivas} inactiva(s)`}
        />
        <Stat
          icon="swap_horiz"
          etiqueta="Solicitudes pendientes"
          valor={reportes.solicitudesPendientes}
          hint={`${reportes.solicitudesAceptadas} por entregar`}
          tono="aviso"
        />
        <Stat
          icon="task_alt"
          etiqueta="Operaciones este mes"
          valor={reportes.operacionesEsteMes}
          hint={`${reportes.operacionesTotal} en total`}
          tono="exito"
        />
      </div>

      <Card>
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
          Valor movido este mes (precio publicado × cantidad)
        </p>
        <p className="font-currency-lg text-currency-lg text-on-surface tnum mt-space-xs">
          {bs(reportes.valorEsteMes)}
        </p>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-sm">
          Es un valor de referencia a partir del precio publicado en cada operación confirmada —
          el precio final acordado presencialmente puede variar.
        </p>
      </Card>
    </>
  )
}
