import { useEffect, useState } from 'react'
import { useDemo } from '../../context/DemoContext'
import { Badge, Button, EmptyState, Estrellas, PageHeader, Table, Td, Tr } from '../../components/ui'
import { fechaHora } from '../../lib/format'

const COLUMNAS = [
  { label: 'Fecha' },
  { label: 'Calificado' },
  { label: 'Autor' },
  { label: 'Estrellas' },
  { label: 'Comentario' },
  { label: '', key: 'acciones' },
]

const FILTROS = [
  { id: 'todas', label: 'Todas' },
  { id: 'con-comentario', label: 'Con comentario' },
  { id: 'ocultos', label: 'Comentarios ocultos' },
  { id: 'bajas', label: '1–2 estrellas' },
]

function Persona({ t }) {
  return (
    <>
      <p className="font-label-md text-label-md text-on-surface">{t.nombreCorto}</p>
      <p className="font-body-sm text-body-sm text-on-surface-variant">{t.taller}</p>
    </>
  )
}

export default function AdminCalificaciones() {
  const { adminCalificaciones, cargarAdminCalificaciones, alternarComentarioCalificacion } =
    useDemo()
  const [filtro, setFiltro] = useState('todas')

  useEffect(() => {
    cargarAdminCalificaciones()
  }, [cargarAdminCalificaciones])

  const lista = adminCalificaciones.filter((c) => {
    if (filtro === 'con-comentario') return Boolean(c.comentario)
    if (filtro === 'ocultos') return c.comentarioOculto
    if (filtro === 'bajas') return c.estrellas <= 2
    return true
  })

  return (
    <>
      <PageHeader
        titulo="Calificaciones"
        descripcion="Calificaciones que los técnicos se dan tras cada operación finalizada. Puedes ocultar un comentario ofensivo: el texto deja de mostrarse, pero las estrellas siguen contando en la reputación. Las calificaciones no se pueden editar ni borrar."
      />

      <div className="flex flex-wrap gap-space-xs">
        {FILTROS.map((f) => (
          <Button
            key={f.id}
            variant={filtro === f.id ? 'primary' : 'secondary'}
            onClick={() => setFiltro(f.id)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {lista.length === 0 ? (
        <EmptyState icon="star_outline" titulo="No hay calificaciones para mostrar" />
      ) : (
        <Table columnas={COLUMNAS}>
          {lista.map((c) => (
            <Tr key={c.id}>
              <Td>
                <span className="tnum whitespace-nowrap">{fechaHora(c.creadaEn)}</span>
                <span className="block font-label-sm text-label-sm text-outline truncate max-w-[12rem]">
                  {c.operacion.skuNombre}
                </span>
              </Td>
              <Td>
                <Persona t={c.calificado} />
              </Td>
              <Td>
                <Persona t={c.autor} />
              </Td>
              <Td>
                <Estrellas valor={c.estrellas} />
              </Td>
              <Td className="max-w-[22rem]">
                {c.comentario ? (
                  <span className="flex flex-col items-start gap-1">
                    <span
                      className={`whitespace-pre-line ${c.comentarioOculto ? 'text-outline line-through' : ''}`}
                    >
                      {c.comentario}
                    </span>
                    {c.comentarioOculto && <Badge tono="error">Oculto</Badge>}
                  </span>
                ) : (
                  <span className="text-outline">—</span>
                )}
              </Td>
              <Td align="right">
                {c.comentario && (
                  <Button
                    variant={c.comentarioOculto ? 'secondary' : 'danger'}
                    icon={c.comentarioOculto ? 'visibility' : 'visibility_off'}
                    onClick={() => alternarComentarioCalificacion(c.id)}
                  >
                    {c.comentarioOculto ? 'Mostrar' : 'Ocultar'}
                  </Button>
                )}
              </Td>
            </Tr>
          ))}
        </Table>
      )}
    </>
  )
}
