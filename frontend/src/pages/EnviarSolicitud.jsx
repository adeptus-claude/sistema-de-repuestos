import { useState } from 'react'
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
  Textarea,
  Thumb,
} from '../components/ui'
import { bs } from '../lib/format'

export default function EnviarSolicitud() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    publicacionPorId,
    tecnicoPorId,
    zonaPorId,
    disponibles,
    crearSolicitud,
    usuarioId,
  } = useDemo()

  const pub = publicacionPorId(id)
  const libres = pub ? disponibles(pub) : 0

  const [cantidad, setCantidad] = useState(1)
  const [modalidad, setModalidad] = useState('presencial')
  const [nota, setNota] = useState('')
  const [error, setError] = useState('')

  if (!pub) {
    return (
      <Card>
        <EmptyState
          icon="search_off"
          titulo="Repuesto no encontrado"
          action={<Button onClick={() => navigate('/buscar')}>Volver al catálogo</Button>}
        />
      </Card>
    )
  }

  const vendedor = tecnicoPorId(pub.tecnicoId)

  if (pub.tecnicoId === usuarioId) {
    return (
      <Card>
        <EmptyState
          icon="block"
          titulo="No puedes solicitarte tu propio repuesto"
          detalle="Esta publicación pertenece a tu inventario."
          action={
            <Button onClick={() => navigate(`/inventario/${pub.id}`)}>Ver en mi inventario</Button>
          }
        />
      </Card>
    )
  }

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    const r = await crearSolicitud({
      publicacionId: pub.id,
      cantidad,
      modalidadEntrega: modalidad,
      nota: nota.trim(),
    })
    if (!r.ok) return setError(r.error)
    navigate(`/solicitudes/${r.id}`)
  }

  const subtotal = (Number(cantidad) || 0) * pub.precio

  return (
    <>
      <PageHeader
        breadcrumb={
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant mb-space-xs">
            <Link to="/buscar" className="hover:underline text-primary">
              Buscar repuestos
            </Link>
            <Icon name="chevron_right" size={16} />
            <Link to={`/repuesto/${pub.id}`} className="hover:underline text-primary truncate">
              {pub.nombre}
            </Link>
            <Icon name="chevron_right" size={16} />
            <span>Solicitud</span>
          </nav>
        }
        titulo="Enviar solicitud de compra"
        descripcion="El vendedor recibirá una notificación interna y podrá aceptar o rechazar tu solicitud."
      />

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardTitle
            icon="assignment"
            title="Datos de la solicitud"
            hint="La cantidad no puede superar las unidades disponibles."
          />

          {error && (
            <div className="mb-space-md">
              <Alerta tono="error" titulo="Revisa la solicitud">
                {error}
              </Alerta>
            </div>
          )}

          <form onSubmit={enviar} className="flex flex-col gap-space-lg">
            <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
              <Field
                label="Cantidad solicitada"
                required
                hint={`Disponibles: ${libres} ${libres === 1 ? 'unidad' : 'unidades'}`}
              >
                <Input
                  type="number"
                  min={1}
                  max={libres}
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  className="tnum"
                />
              </Field>

              <Field label="Precio publicado por unidad">
                <Input value={bs(pub.precio)} readOnly disabled className="tnum" />
              </Field>
            </div>

            <fieldset className="flex flex-col gap-space-sm">
              <legend className="font-label-md text-label-md text-on-surface-variant mb-space-xs">
                Modalidad de entrega preferida <span className="text-error">*</span>
              </legend>
              <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
                {[
                  {
                    v: 'presencial',
                    icon: 'storefront',
                    t: 'Entrega presencial',
                    d: 'Recoges el repuesto en el puesto del vendedor.',
                  },
                  {
                    v: 'envio',
                    icon: 'local_shipping',
                    t: 'Envío coordinado',
                    d: 'Acuerdan el envío entre técnicos. Sin seguimiento GPS.',
                  },
                ].map((o) => (
                  <label
                    key={o.v}
                    className={`flex items-start gap-space-sm p-space-md border rounded-lg cursor-pointer transition-colors ${
                      modalidad === o.v
                        ? 'border-primary-container bg-surface-container-low ring-[3px] ring-primary-container/15'
                        : 'border-outline-variant hover:bg-surface-container-low'
                    }`}
                  >
                    <input
                      type="radio"
                      name="modalidad"
                      value={o.v}
                      checked={modalidad === o.v}
                      onChange={() => setModalidad(o.v)}
                      className="mt-1 accent-[#2563eb]"
                    />
                    <span>
                      <span className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface">
                        <Icon name={o.icon} size={18} className="text-primary" />
                        {o.t}
                      </span>
                      <span className="block font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                        {o.d}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Field
              label="Nota para el vendedor"
              hint="Opcional. Útil para indicar urgencia o detalles de la recogida."
            >
              <Textarea
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                rows={4}
                placeholder="Ej.: necesito la pieza para una reparación de hoy, paso a media tarde."
              />
            </Field>

            <Alerta tono="info" titulo="Precio y pago">
              El precio mostrado es el publicado por el vendedor. Cualquier ajuste se negocia
              presencialmente y el pago se realiza fuera de la plataforma.
            </Alerta>

            <div className="flex items-center justify-end gap-space-sm pt-space-sm border-t border-outline-variant">
              <Button variant="secondary" onClick={() => navigate(`/repuesto/${pub.id}`)}>
                Cancelar
              </Button>
              <Button type="submit" icon="send" disabled={libres === 0}>
                Enviar solicitud
              </Button>
            </div>
          </form>
        </Card>

        <div className="flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="inventory_2" title="Repuesto solicitado" />
            <div className="flex items-start gap-space-md">
              <Thumb categoriaId={pub.categoriaId} imagenUrl={pub.imagenUrl} size={48} />
              <div className="min-w-0">
                <p className="font-headline-sm text-headline-sm text-on-surface">{pub.nombre}</p>
                <p className="font-label-sm text-label-sm text-outline tnum mt-0.5">{pub.sku}</p>
                <div className="flex flex-wrap gap-space-xs mt-space-sm">
                  <Badge tono="neutro">{pub.marca}</Badge>
                  {pub.modelos.map((m) => (
                    <Badge key={m} tono="neutro">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <dl className="mt-space-lg flex flex-col gap-space-sm border-t border-outline-variant pt-space-md">
              <div className="flex items-center justify-between">
                <dt className="font-body-sm text-body-sm text-on-surface-variant">
                  Precio unitario
                </dt>
                <dd className="font-currency-md text-currency-md tnum flex items-center gap-space-xs">
                  {bs(pub.precio)}
                  {pub.precioNegociable && <Badge tono="info">Negociable</Badge>}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-body-sm text-body-sm text-on-surface-variant">Cantidad</dt>
                <dd className="font-currency-md text-currency-md tnum">{Number(cantidad) || 0}</dd>
              </div>
              <div className="flex items-center justify-between pt-space-sm border-t border-outline-variant">
                <dt className="font-label-md text-label-md uppercase tracking-wider text-secondary">
                  Referencia estimada
                </dt>
                <dd className="font-currency-lg text-currency-lg tnum">{bs(subtotal)}</dd>
              </div>
            </dl>
            <p className="font-label-sm text-label-sm text-outline mt-space-sm">
              Monto de referencia según el precio publicado. No es un cobro.
            </p>
          </Card>

          <Card>
            <CardTitle icon="store" title="Vendedor" />
            <p className="font-headline-sm text-headline-sm text-on-surface">{vendedor?.taller}</p>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {vendedor?.nombreCorto}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-sm flex items-center gap-space-xs">
              <Icon name="location_on" size={16} className="text-outline" />
              {zonaPorId(vendedor?.zonaId)?.nombre}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs">
              <Icon name="schedule" size={16} className="text-outline" />
              {vendedor?.horario}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs tnum">
              <Icon name="call" size={16} className="text-outline" />
              {vendedor?.celular}
            </p>
            <Button
              variant="secondary"
              icon="person"
              className="mt-space-sm w-full"
              onClick={() => navigate(`/tecnicos/${vendedor?.id}`)}
            >
              Ver perfil completo
            </Button>
          </Card>
        </div>
      </div>
    </>
  )
}
