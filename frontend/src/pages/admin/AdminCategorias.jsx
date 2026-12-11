import { useState } from 'react'
import { useDemo } from '../../context/DemoContext'
import {
  Alerta,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Table,
  Td,
  Tr,
} from '../../components/ui'
import { useRefresco } from '../../lib/refresco'

const COLUMNAS = [{ label: 'Nombre' }, { label: 'Publicaciones', align: 'right' }, { label: '', key: 'acciones' }]

export default function AdminCategorias() {
  const { categorias, cargarAdminCategorias, crearCategoria, actualizarCategoria, eliminarCategoria } =
    useDemo()

  const [modal, setModal] = useState(null) // {modo:'nueva'} | {modo:'editar', categoria}
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')

  useRefresco(cargarAdminCategorias)

  const abrirNueva = () => {
    setNombre('')
    setError('')
    setModal({ modo: 'nueva' })
  }

  const abrirEditar = (categoria) => {
    setNombre(categoria.nombre)
    setError('')
    setModal({ modo: 'editar', categoria })
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!nombre.trim()) return setError('Indica un nombre.')
    const r =
      modal.modo === 'nueva'
        ? await crearCategoria(nombre.trim())
        : await actualizarCategoria(modal.categoria.id, nombre.trim())
    if (!r.ok) return setError(r.error)
    setModal(null)
  }

  const eliminar = async (categoria) => {
    if (!window.confirm(`¿Eliminar la categoría "${categoria.nombre}"?`)) return
    await eliminarCategoria(categoria.id)
  }

  return (
    <>
      <PageHeader
        titulo="Categorías"
        descripcion="Clasificación de los repuestos publicados en el catálogo."
        acciones={
          <Button icon="add" onClick={abrirNueva}>
            Nueva categoría
          </Button>
        }
      />

      {categorias.length === 0 ? (
        <EmptyState icon="category" titulo="Sin categorías" />
      ) : (
        <Table columnas={COLUMNAS}>
          {categorias.map((c) => (
            <Tr key={c.id}>
              <Td>{c.nombre}</Td>
              <Td align="right" className="tnum">
                {c._count?.publicaciones ?? 0}
              </Td>
              <Td align="right">
                <span className="flex items-center justify-end gap-space-xs">
                  <Button variant="secondary" icon="edit" title="Editar categoría" onClick={() => abrirEditar(c)} />
                  <Button
                    variant="danger"
                    icon="delete"
                    onClick={() => eliminar(c)}
                    disabled={(c._count?.publicaciones ?? 0) > 0}
                    title={
                      (c._count?.publicaciones ?? 0) > 0
                        ? 'No se puede eliminar: tiene publicaciones asociadas'
                        : 'Eliminar categoría'
                    }
                  />
                </span>
              </Td>
            </Tr>
          ))}
        </Table>
      )}

      <Modal
        abierto={!!modal}
        onClose={() => setModal(null)}
        titulo={modal?.modo === 'nueva' ? 'Nueva categoría' : 'Editar categoría'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button icon="save" onClick={guardar}>
              Guardar
            </Button>
          </>
        }
      >
        <form onSubmit={guardar} className="flex flex-col gap-space-md">
          {error && (
            <Alerta tono="error" titulo="No se pudo guardar">
              {error}
            </Alerta>
          )}
          <Field label="Nombre" required>
            <Input value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
          </Field>
        </form>
      </Modal>
    </>
  )
}
