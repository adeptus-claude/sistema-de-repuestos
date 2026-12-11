import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import {
  Alerta,
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Icon,
  PageHeader,
  FotoRepuesto,
  Reputacion,
} from '../components/ui'
import { bs, distanciaKm, distanciaTexto, tonoEstado } from '../lib/format'

function Dato({ etiqueta, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
        {etiqueta}
      </span>
      <span className="font-body-md text-body-md text-on-surface">{children}</span>
    </div>
  )
}

export default function DetalleRepuesto() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    usuario,
    usuarioId,
    publicacionPorId,
    tecnicoPorId,
    categoriaPorId,
    zonaPorId,
    disponibles,
    estadoPublicacion,
    solicitudes,
  } = useDemo()

  const pub = publicacionPorId(id)

  if (!pub) {
    return (
      <Card>
        <EmptyState
          icon="search_off"
          titulo="Repuesto no encontrado"
          detalle="La publicación ya no existe o fue retirada por su propietario."
          action={<Button onClick={() => navigate('/buscar')}>Volver al catálogo</Button>}
        />
      </Card>
    )
  }

  const vendedor = tecnicoPorId(pub.tecnicoId)
  const esPropio = pub.tecnicoId === usuarioId
  const libres = disponibles(pub)
  const est = estadoPublicacion(pub)
  const km = distanciaKm(usuario?.coords, vendedor?.coords)

  const miSolicitudAbierta = solicitudes.find(
    (s) =>
      s.publicacionId === pub.id &&
      s.compradorId === usuarioId &&
      ['pendiente', 'aceptada'].includes(s.estado) &&
      s.entrega !== 'finalizada',
  )

  return (
    <>
      <PageHeader
        breadcrumb={
          <nav className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant mb-space-xs">
            <Link to="/buscar" className="hover:underline text-primary">
              Buscar repuestos
            </Link>
            <Icon name="chevron_right" size={16} />
            <span className="truncate">{pub.nombre}</span>
          </nav>
        }
        titulo={pub.nombre}
        descripcion={`${pub.marca} · Compatible con ${pub.modelos.join(', ')}`}
        acciones={
          esPropio ? (
            <Button
              variant="secondary"
              icon="edit"
              onClick={() => navigate(`/inventario/${pub.id}/editar`)}
            >
              Editar publicación
            </Button>
          ) : (
            <Button
              icon="add_shopping_cart"
              disabled={libres === 0 || !!miSolicitudAbierta}
              onClick={() => navigate(`/repuesto/${pub.id}/solicitar`)}
            >
              Enviar solicitud de compra
            </Button>
          )
        }
      />

      {esPropio && (
        <Alerta tono="info" titulo="Esta es tu propia publicación">
          Lo que ves aquí es la vista que tienen los demás técnicos de la red.
        </Alerta>
      )}

      {miSolicitudAbierta && (
        <Alerta
          tono="aviso"
          titulo="Ya tienes una solicitud en curso para este repuesto"
          action={
            <Button
              variant="secondary"
              onClick={() => navigate(`/solicitudes/${miSolicitudAbierta.id}`)}
            >
              Ver solicitud
            </Button>
          }
        >
          Solicitud {miSolicitudAbierta.id} por {miSolicitudAbierta.cantidad}{' '}
          {miSolicitudAbierta.cantidad === 1 ? 'unidad' : 'unidades'} ·{' '}
          {miSolicitudAbierta.estado === 'pendiente'
            ? 'esperando respuesta del vendedor'
            : 'aceptada, unidades reservadas'}
          .
        </Alerta>
      )}

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <div className="xl:col-span-2 flex flex-col gap-space-lg">
          <Card>
            <div className="flex flex-col sm:flex-row gap-space-lg">
              <FotoRepuesto
                categoriaId={pub.categoriaId}
                imagenUrl={pub.imagenUrl}
                nombre={pub.nombre}
                className="w-full sm:w-56 h-48 rounded-lg border border-outline-variant/60 shrink-0"
              />
              <div className="flex-1 flex flex-col gap-space-md">
                <div className="flex items-start justify-between gap-space-md">
                  {pub.sku && (
                    <div>
                      <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                        SKU / Código
                      </p>
                      <p className="font-headline-md text-headline-md text-on-surface tnum">
                        {pub.sku}
                      </p>
                    </div>
                  )}
                  <Badge tono={tonoEstado(est)}>
                    {est === 'disponible'
                      ? 'Disponible'
                      : est === 'reservado'
                        ? 'Reservado'
                        : est === 'agotado'
                          ? 'Agotado'
                          : 'Inactivo'}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-space-md">
                  <div>
                    <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      Precio publicado
                    </p>
                    <p className="font-currency-lg text-currency-lg text-on-surface tnum flex items-center gap-space-xs">
                      {bs(pub.precio)}
                      {pub.precioNegociable && <Badge tono="info">Negociable</Badge>}
                    </p>
                  </div>
                  <div>
                    <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      Unidades disponibles
                    </p>
                    <p className="font-currency-lg text-currency-lg text-on-surface tnum">
                      {libres}
                      {pub.cantidadReservada > 0 && (
                        <span className="font-body-sm text-body-sm text-on-surface-variant ml-space-xs">
                          ({pub.cantidadReservada} reservadas)
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-space-xs">
                  <Badge tono="info">{categoriaPorId(pub.categoriaId)?.nombre}</Badge>
                  <Badge tono="neutro">{pub.marca}</Badge>
                  {pub.modelos.map((m) => (
                    <Badge key={m} tono="neutro">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle icon="description" title="Descripción del vendedor" />
            <p className="font-body-md text-body-md text-on-surface-variant whitespace-pre-line">
              {pub.descripcion}
            </p>
          </Card>

          <Card>
            <CardTitle
              icon="info"
              title="Cómo funciona la compra"
              hint="Reglas acordadas para la plataforma."
            />
            <ol className="flex flex-col gap-space-md">
              {[
                'Envías la solicitud indicando la cantidad que necesitas y la modalidad de entrega.',
                'El vendedor recibe una notificación interna y acepta o rechaza la solicitud.',
                'Si acepta, el sistema reserva las unidades para que nadie más las comprometa.',
                'Coordinan la entrega: presencial en el puesto o envío entre técnicos.',
                'El precio final y el pago se acuerdan presencialmente, fuera de la plataforma.',
                'El vendedor confirma la entrega y la operación queda en el historial.',
              ].map((paso, i) => (
                <li key={paso} className="flex items-start gap-space-sm">
                  <span className="w-6 h-6 rounded-full bg-primary-fixed text-on-primary-fixed font-label-md text-label-md flex items-center justify-center shrink-0 tnum">
                    {i + 1}
                  </span>
                  <span className="font-body-md text-body-md text-on-surface-variant">{paso}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-space-lg">
          <Card>
            <CardTitle icon="store" title="Técnico propietario" />
            <div className="flex flex-col gap-space-md">
              <div>
                <p className="font-headline-sm text-headline-sm text-on-surface">
                  {vendedor?.taller}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {vendedor?.nombreCorto}
                </p>
                <Reputacion reputacion={vendedor?.reputacion} className="mt-space-xs" />
              </div>
              <Dato etiqueta="Dirección del puesto">{vendedor?.direccion}</Dato>
              <Dato etiqueta="Zona">{zonaPorId(vendedor?.zonaId)?.nombre}</Dato>
              <Dato etiqueta="Distancia aproximada">
                <span className="tnum">{distanciaTexto(km)}</span>
              </Dato>
              <Dato etiqueta="Horario de atención">{vendedor?.horario}</Dato>
              <Dato etiqueta="Celular de contacto">
                <span className="tnum">{vendedor?.celular}</span>
              </Dato>
              <Button
                variant="secondary"
                icon="person"
                onClick={() => navigate(`/tecnicos/${vendedor?.id}`)}
              >
                Ver perfil del técnico
              </Button>
              <Button
                variant="secondary"
                icon="distance"
                onClick={() => navigate(`/mapa?tecnico=${vendedor?.id}`)}
              >
                Ver puesto en el mapa
              </Button>
            </div>
          </Card>

          {!esPropio && (
            <Card className="bg-surface-container-low">
              <p className="font-body-sm text-body-sm text-on-surface-variant flex items-start gap-space-sm">
                <Icon name="handshake" size={18} className="text-primary mt-0.5 shrink-0" />
                <span>
                  La plataforma no procesa pagos. Cualquier ajuste de precio se acuerda
                  presencialmente entre ambos técnicos.
                </span>
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
