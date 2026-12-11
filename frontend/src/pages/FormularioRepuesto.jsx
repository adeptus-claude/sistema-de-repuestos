import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Alerta,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Field,
  Icon,
  Input,
  PageHeader,
  Select,
  Textarea,
  Thumb,
} from '../components/ui'
import { bs } from '../lib/format'
import { urlImagen } from '../lib/api'
import { optimizarImagen, tamanoLegible } from '../lib/imagen'

const VACIO = {
  nombre: '',
  sku: '',
  categoriaId: '',
  marca: '',
  modelos: [],
  descripcion: '',
  cantidadTotal: 1,
  precio: '',
  precioNegociable: false,
}

export default function FormularioRepuesto({ modo = 'nuevo' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    categorias,
    marcas,
    modelos,
    publicacionPorId,
    categoriaPorId,
    crearPublicacion,
    actualizarPublicacion,
    usuarioId,
  } = useDemo()

  const existente = modo === 'editar' ? publicacionPorId(id) : null
  const [form, setForm] = useState(existente ? { ...existente } : VACIO)
  const [errores, setErrores] = useState({})
  const [errorServidor, setErrorServidor] = useState('')
  const [imagenArchivo, setImagenArchivo] = useState(null)
  const [imagenPreview, setImagenPreview] = useState(urlImagen(existente?.imagenUrl, 800))
  // null | 'preparando' | texto con el resultado
  const [estadoFoto, setEstadoFoto] = useState(null)
  const fotoElegida = useRef(null)
  const [modeloPersonalizado, setModeloPersonalizado] = useState('')
  const [arrastrando, setArrastrando] = useState(false)

  if (modo === 'editar' && !existente) {
    return (
      <Card>
        <EmptyState
          icon="search_off"
          titulo="Publicación no encontrada"
          action={<Button onClick={() => navigate('/inventario')}>Volver al inventario</Button>}
        />
      </Card>
    )
  }

  if (modo === 'editar' && existente.tecnicoId !== usuarioId) {
    return (
      <Card>
        <EmptyState
          icon="lock"
          titulo="No puedes editar esta publicación"
          detalle="Solo el técnico propietario puede modificar su inventario."
          action={<Button onClick={() => navigate('/inventario')}>Volver al inventario</Button>}
        />
      </Card>
    )
  }

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v, ...(k === 'marca' ? { modelos: [] } : {}) }))
    setErrores((e) => ({ ...e, [k]: undefined }))
  }

  const elegirImagen = async (archivo) => {
    if (!archivo) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
      setErrores((e) => ({ ...e, imagen: 'El archivo debe ser una imagen JPG, PNG o WEBP.' }))
      return
    }
    setImagenArchivo(archivo)
    setImagenPreview(URL.createObjectURL(archivo))
    setErrores((e) => ({ ...e, imagen: undefined }))
    // Se reduce desde ya, mientras se llena el resto: publicar tarda menos.
    fotoElegida.current = archivo
    setEstadoFoto('preparando')
    const { antes, despues } = await optimizarImagen(archivo)
    if (fotoElegida.current !== archivo) return // eligió otra mientras tanto
    setEstadoFoto(
      despues < antes
        ? `Foto lista · ${tamanoLegible(antes)} → ${tamanoLegible(despues)}`
        : `Foto lista · ${tamanoLegible(antes)}`,
    )
  }

  const soltarImagen = (e) => {
    e.preventDefault()
    setArrastrando(false)
    elegirImagen(e.dataTransfer.files?.[0])
  }

  const alternarModelo = (m) =>
    setForm((f) => ({
      ...f,
      modelos: f.modelos.includes(m) ? f.modelos.filter((x) => x !== m) : [...f.modelos, m],
    }))

  const agregarModeloPersonalizado = () => {
    const m = modeloPersonalizado.trim()
    if (!m || form.modelos.includes(m)) return
    setForm((f) => ({ ...f, modelos: [...f.modelos, m] }))
    setModeloPersonalizado('')
    setErrores((e) => ({ ...e, modelos: undefined }))
  }

  const validar = () => {
    const e = {}
    if (!form.nombre.trim()) e.nombre = 'Indica el nombre del repuesto.'
    if (!form.categoriaId) e.categoriaId = 'Selecciona una categoría.'
    if (!form.marca) e.marca = 'Selecciona la marca.'
    if (form.modelos.length === 0) e.modelos = 'Marca al menos un modelo compatible.'
    if (modo === 'nuevo' && !imagenArchivo) e.imagen = 'Sube una fotografía del repuesto.'
    const cant = Number(form.cantidadTotal)
    if (Number.isNaN(cant) || cant < 0) e.cantidadTotal = 'La cantidad debe ser 0 o mayor.'
    if (modo === 'editar' && cant < existente.cantidadReservada)
      e.cantidadTotal = `No puede ser menor que las ${existente.cantidadReservada} unidades reservadas.`
    const precio = Number(form.precio)
    if (!precio || precio <= 0) e.precio = 'Indica el precio publicado en bolivianos.'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const enviar = async (ev) => {
    ev.preventDefault()
    if (!validar()) return
    setErrorServidor('')
    const datos = {
      nombre: form.nombre.trim(),
      sku: form.sku.trim().toUpperCase(),
      categoriaId: form.categoriaId,
      marca: form.marca,
      modelos: form.modelos,
      descripcion: form.descripcion.trim(),
      cantidadTotal: Number(form.cantidadTotal),
      precio: Number(form.precio),
      precioNegociable: !!form.precioNegociable,
      ...(imagenArchivo ? { imagen: imagenArchivo } : {}),
    }
    if (modo === 'editar') {
      const r = await actualizarPublicacion(existente.id, datos)
      if (!r.ok) return setErrorServidor(r.error)
      navigate(`/inventario/${existente.id}`)
    } else {
      const r = await crearPublicacion(datos)
      if (!r.ok) return setErrorServidor(r.error)
      navigate(`/inventario/${r.id}`)
    }
  }

  const hayErrores = Object.values(errores).some(Boolean)

  return (
    <>
      <PageHeader
        breadcrumb={
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant mb-space-xs">
            <Link to="/inventario" className="hover:underline text-primary">
              Mi inventario
            </Link>
            <Icon name="chevron_right" size={16} />
            <span>{modo === 'editar' ? 'Editar repuesto' : 'Registrar repuesto'}</span>
          </nav>
        }
        titulo={modo === 'editar' ? 'Editar repuesto' : 'Registrar nuevo repuesto'}
        descripcion="Los datos que registres son los que verán los demás técnicos en el catálogo y en el mapa."
      />

      {hayErrores && (
        <Alerta tono="error" titulo="Revisa los campos marcados">
          Hay {Object.values(errores).filter(Boolean).length} campo(s) con datos incompletos o no
          válidos.
        </Alerta>
      )}

      {errorServidor && (
        <Alerta tono="error" titulo="No se pudo guardar">
          {errorServidor}
        </Alerta>
      )}

      <form onSubmit={enviar} className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <div className="xl:col-span-2 flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="inventory_2" title="Identificación del repuesto" />
            <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
              <Field
                label="Nombre del repuesto"
                required
                error={errores.nombre}
                className="sm:col-span-2"
              >
                <Input
                  value={form.nombre}
                  onChange={(e) => set('nombre', e.target.value)}
                  placeholder="Ej.: Módulo pantalla Super AMOLED Galaxy A54"
                />
              </Field>
              <Field
                label="Código interno / SKU"
                error={errores.sku}
                hint="Opcional. Te sirve para ubicar la pieza en tu puesto."
              >
                <Input
                  value={form.sku}
                  onChange={(e) => set('sku', e.target.value)}
                  placeholder="PAN-SAM-A54"
                  className="tnum uppercase"
                />
              </Field>
              <Field label="Categoría" required error={errores.categoriaId}>
                <Select
                  value={form.categoriaId}
                  onChange={(e) => set('categoriaId', e.target.value)}
                >
                  <option value="">Selecciona una categoría</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Card>

          <Card>
            <CardTitle
              icon="smartphone"
              title="Compatibilidad"
              hint="Elige la marca y marca todos los modelos en los que encaja la pieza."
            />
            <div className="flex flex-col gap-space-md">
              <Field label="Marca" required error={errores.marca} className="sm:max-w-xs">
                <Select value={form.marca} onChange={(e) => set('marca', e.target.value)}>
                  <option value="">Selecciona la marca</option>
                  {marcas.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="flex flex-col gap-space-xs">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Modelos compatibles <span className="text-error">*</span>
                </span>
                {!form.marca ? (
                  <p className="font-body-sm text-body-sm text-outline">
                    Selecciona primero una marca para ver sus modelos.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-space-sm">
                      {(modelos[form.marca] || []).map((m) => {
                        const activo = form.modelos.includes(m)
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => alternarModelo(m)}
                            className={`px-space-md h-9 rounded border font-label-md text-label-md interactivo ${
                              activo
                                ? 'bg-primary-fixed border-primary-container text-on-primary-fixed'
                                : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                            }`}
                          >
                            {activo && <Icon name="check" size={16} className="mr-1 inline-block check-aparece" />}
                            {m}
                          </button>
                        )
                      })}
                      {form.modelos
                        .filter((m) => !(modelos[form.marca] || []).includes(m))
                        .map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => alternarModelo(m)}
                            className="px-space-md h-9 rounded border font-label-md text-label-md interactivo bg-primary-fixed border-primary-container text-on-primary-fixed flex items-center gap-1"
                          >
                            {m}
                            <Icon name="close" size={14} />
                          </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-space-sm pt-space-xs">
                      <Input
                        value={modeloPersonalizado}
                        onChange={(e) => setModeloPersonalizado(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            agregarModeloPersonalizado()
                          }
                        }}
                        placeholder="¿No está en la lista? Escribe el modelo y agrégalo"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        icon="add"
                        onClick={agregarModeloPersonalizado}
                      >
                        Agregar
                      </Button>
                    </div>
                  </>
                )}
                {errores.modelos && (
                  <span className="font-body-sm text-body-sm text-error flex items-center gap-1">
                    <Icon name="error" size={14} />
                    {errores.modelos}
                  </span>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle icon="description" title="Descripción y fotografías" />
            <div className="flex flex-col gap-space-md">
              <Field
                label="Descripción"
                hint="Indica el estado de la pieza, si fue probada y qué incluye."
              >
                <Textarea
                  value={form.descripcion}
                  onChange={(e) => set('descripcion', e.target.value)}
                  rows={4}
                  placeholder="Ej.: módulo completo con marco, probado antes del empaque, incluye adhesivo."
                />
              </Field>

              <div className="flex flex-col gap-space-xs">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Fotografía del repuesto <span className="text-error">*</span>
                </span>
                <label
                  onDragOver={(e) => {
                    e.preventDefault()
                    setArrastrando(true)
                  }}
                  onDragLeave={() => setArrastrando(false)}
                  onDrop={soltarImagen}
                  className={`cursor-pointer border border-dashed rounded-lg p-space-lg flex flex-col items-center gap-space-sm text-center transition-[background-color,border-color,transform] duration-200 ${
                    arrastrando
                      ? 'border-primary bg-primary-container/15 scale-[1.02]'
                      : errores.imagen
                        ? 'border-error bg-error-container/10'
                        : 'border-outline-variant bg-surface-container-low/50 hover:bg-surface-container-low'
                  }`}
                >
                  {imagenPreview ? (
                    <span
                      key={imagenPreview}
                      className="check-aparece relative block overflow-hidden rounded-lg"
                    >
                      <img
                        src={imagenPreview}
                        alt="Vista previa del repuesto"
                        className="h-40 max-w-full object-contain"
                      />
                      {estadoFoto === 'preparando' && (
                        <span className="escaner absolute inset-x-0 top-0 h-1/3" aria-hidden="true" />
                      )}
                    </span>
                  ) : (
                    <Icon
                      name="add_photo_alternate"
                      size={36}
                      className={`transition-transform duration-200 ${arrastrando ? 'scale-125 text-primary' : 'text-outline'}`}
                    />
                  )}
                  {estadoFoto && (
                    <span
                      role="status"
                      className={`font-label-md text-label-md flex items-center gap-1 ${estadoFoto === 'preparando' ? 'text-primary' : 'text-[#065f46]'}`}
                    >
                      {estadoFoto === 'preparando' ? (
                        'Preparando tu foto…'
                      ) : (
                        <>
                          <Icon name="check_circle" size={16} fill className="check-aparece" />
                          {estadoFoto}
                        </>
                      )}
                    </span>
                  )}
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {arrastrando
                      ? 'Suelta la imagen aquí.'
                      : imagenPreview
                        ? 'Arrastra una imagen o haz clic para cambiarla.'
                        : 'Arrastra una imagen aquí o haz clic para seleccionarla desde tu equipo.'}
                  </p>
                  <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">
                    JPG, PNG o WEBP · se optimiza al subir
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => elegirImagen(e.target.files?.[0])}
                  />
                </label>
                {errores.imagen && (
                  <span className="font-body-sm text-body-sm text-error flex items-center gap-1">
                    <Icon name="error" size={14} />
                    {errores.imagen}
                  </span>
                )}
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="sell" title="Cantidad y precio" />
            <div className="flex flex-col gap-space-md">
              <Field
                label="Cantidad en el puesto"
                required
                error={errores.cantidadTotal}
                hint={
                  modo === 'editar' && existente.cantidadReservada > 0
                    ? `${existente.cantidadReservada} unidades están reservadas.`
                    : 'Unidades físicas que tienes disponibles.'
                }
              >
                <Input
                  type="number"
                  min={0}
                  value={form.cantidadTotal}
                  onChange={(e) => set('cantidadTotal', e.target.value)}
                  className="tnum"
                />
              </Field>

              <Field
                label="Precio publicado (Bs.)"
                required
                error={errores.precio}
                hint="Es el precio que verán los compradores. La negociación es presencial."
              >
                <Input
                  type="number"
                  min={1}
                  step="0.01"
                  value={form.precio}
                  onChange={(e) => set('precio', e.target.value)}
                  placeholder="620.00"
                  className="tnum"
                />
              </Field>

              <label className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[#2563eb]"
                  checked={form.precioNegociable}
                  onChange={(e) => set('precioNegociable', e.target.checked)}
                />
                Precio negociable
              </label>
            </div>
          </Card>

          <Card>
            <CardTitle icon="preview" title="Vista previa" />
            <div className="flex items-start gap-space-md">
              {imagenPreview ? (
                <img
                  src={imagenPreview}
                  alt=""
                  className="w-12 h-12 rounded object-cover border border-outline-variant/50 shrink-0"
                />
              ) : (
                <Thumb categoriaId={form.categoriaId} size={48} />
              )}
              <div className="min-w-0">
                <p className="font-headline-sm text-headline-sm text-on-surface">
                  {form.nombre || 'Nombre del repuesto'}
                </p>
                <p className="font-label-sm text-label-sm text-outline tnum">
                  {form.sku ? form.sku.toUpperCase() : 'SKU'}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-xs">
                  {categoriaPorId(form.categoriaId)?.nombre || 'Categoría'}
                </p>
                <div className="flex flex-wrap gap-space-xs mt-space-sm">
                  {form.marca && <Badge tono="neutro">{form.marca}</Badge>}
                  {form.modelos.map((m) => (
                    <Badge key={m} tono="neutro">
                      {m}
                    </Badge>
                  ))}
                </div>
                <p className="font-currency-lg text-currency-lg text-on-surface tnum mt-space-md flex items-center gap-space-xs">
                  {form.precio ? bs(form.precio) : 'Bs. —'}
                  {form.precioNegociable && <Badge tono="info">Negociable</Badge>}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant tnum">
                  {Number(form.cantidadTotal) || 0} unidad
                  {Number(form.cantidadTotal) === 1 ? '' : 'es'}
                </p>
              </div>
            </div>
          </Card>

          <Card className="flex flex-col gap-space-sm">
            <Button type="submit" icon="save" className="h-10">
              {modo === 'editar' ? 'Guardar cambios' : 'Publicar repuesto'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate(modo === 'editar' ? `/inventario/${id}` : '/inventario')}
            >
              Cancelar
            </Button>
          </Card>
        </div>
      </form>
    </>
  )
}
