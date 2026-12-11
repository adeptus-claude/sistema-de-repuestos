import { Link, useNavigate } from 'react-router-dom'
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
  Stat,
  Table,
  Td,
  Thumb,
  Tr,
} from '../components/ui'
import {
  bs,
  ETIQUETA_ENTREGA,
  ETIQUETA_OPERACION,
  fechaHora,
  plural,
  tonoEstado,
} from '../lib/format'

export default function Inicio() {
  const navigate = useNavigate()
  const {
    usuario,
    usuarioId,
    publicaciones,
    solicitudes,
    operaciones,
    misNotificaciones,
    zonaPorId,
    repuestoDe,
    tecnicoPorId,
    disponibles,
    estadoPublicacion,
  } = useDemo()

  const misPublicaciones = publicaciones.filter((p) => p.tecnicoId === usuarioId)
  const unidades = misPublicaciones.reduce((a, p) => a + disponibles(p), 0)
  const reservadas = misPublicaciones.reduce((a, p) => a + p.cantidadReservada, 0)
  const agotadas = misPublicaciones.filter((p) => estadoPublicacion(p) === 'agotado').length

  const recibidasPendientes = solicitudes.filter(
    (s) => s.vendedorId === usuarioId && s.estado === 'pendiente',
  )
  const porEntregar = solicitudes.filter(
    (s) =>
      s.vendedorId === usuarioId &&
      s.estado === 'aceptada' &&
      s.entrega !== 'finalizada',
  )
  const porRecibir = solicitudes.filter(
    (s) =>
      s.compradorId === usuarioId && s.estado === 'aceptada' && s.entrega !== 'finalizada',
  )
  const compras = operaciones.filter(
    (o) => o.compradorId === usuarioId && o.estado === 'finalizada',
  )
  const totalComprado = compras.reduce((a, o) => a + o.cantidad * o.precioPublicado, 0)
  const misEnviadas = solicitudes.filter((s) => s.compradorId === usuarioId)
  const ventas = operaciones.filter(
    (o) => o.vendedorId === usuarioId && o.estado === 'finalizada',
  )
  const entregas = [...porEntregar, ...porRecibir]
  const totalVendido = ventas.reduce((a, o) => a + o.cantidad * o.precioPublicado, 0)

  return (
    <>
      <PageHeader
        titulo={`Buen día, ${usuario?.nombres}`}
        descripcion={
          <span className="flex items-center gap-x-space-sm gap-y-space-xs flex-wrap">
            <span className="flex items-center gap-space-xs font-semibold text-on-surface">
              <Icon name="store" size={18} className="text-primary" />
              {usuario?.taller}
            </span>
            <span className="flex items-center gap-space-xs">
              <Icon name="location_on" size={16} className="text-outline" />
              {usuario?.direccion}
            </span>
            <span className="flex items-center gap-space-xs">
              <Icon name="distance" size={16} className="text-outline" />
              {zonaPorId(usuario?.zonaId)?.nombre}
            </span>
          </span>
        }
        acciones={
          <>
            <Button icon="add_circle" onClick={() => navigate('/inventario/nuevo')}>
              Registrar repuesto
            </Button>
            <Button variant="secondary" icon="manage_search" onClick={() => navigate('/buscar')}>
              Buscar en el catálogo
            </Button>
            <Button variant="secondary" icon="share_location" onClick={() => navigate('/mapa')}>
              Ver mapa
            </Button>
          </>
        }
      />

      {recibidasPendientes.length > 0 && (
        <Alerta
          tono="aviso"
          titulo={`${plural(recibidasPendientes.length, 'solicitud', 'solicitudes')} esperando tu respuesta`}
          action={
            <Button variant="secondary" onClick={() => navigate('/solicitudes')}>
              Revisar
            </Button>
          }
        >
          Mientras no respondas, las unidades siguen disponibles para otros técnicos de la red.
        </Alerta>
      )}

      <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2 xl:grid-cols-3">
        <Stat
          icon="inventory_2"
          etiqueta="Unidades disponibles"
          valor={unidades}
          tono="exito"
          hint={plural(misPublicaciones.length, 'publicación', 'publicaciones')}
        />
        <Stat
          icon="lock_clock"
          etiqueta="Unidades reservadas"
          valor={reservadas}
          tono="aviso"
          hint="Comprometidas en solicitudes aceptadas"
        />
        <Stat
          icon="swap_horiz"
          etiqueta="Solicitudes pendientes"
          valor={recibidasPendientes.length}
          tono={recibidasPendientes.length ? 'aviso' : 'neutro'}
          hint={`${plural(
            misEnviadas.filter((s) => s.estado === 'pendiente').length,
            'enviada',
            'enviadas',
          )} por ti`}
        />
        <Stat
          icon="payments"
          etiqueta="Ventas registradas"
          valor={bs(totalVendido)}
          hint={`${plural(ventas.length, 'operación finalizada', 'operaciones finalizadas')}`}
        />
        <Stat
          icon="shopping_cart"
          etiqueta="Compras registradas"
          valor={bs(totalComprado)}
          hint={`${plural(compras.length, 'operación finalizada', 'operaciones finalizadas')}`}
        />
        <Stat
          icon="local_shipping"
          etiqueta="Compras por recibir"
          valor={porRecibir.length}
          tono={porRecibir.length ? 'aviso' : 'neutro'}
          hint="Aceptadas por el vendedor"
        />
      </div>

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3">
        <Card className="xl:col-span-2" padded={false}>
          <div className="p-space-lg pb-0">
            <CardTitle
              icon="swap_horiz"
              title="Solicitudes recibidas"
              hint="Acepta para reservar las unidades o rechaza para liberarlas."
              action={
                <Link
                  to="/solicitudes"
                  className="font-label-md text-label-md text-primary hover:underline"
                >
                  Ver todas
                </Link>
              }
            />
          </div>
          {recibidasPendientes.length === 0 ? (
            <EmptyState
              icon="inbox"
              titulo="Sin solicitudes pendientes"
              detalle="Cuando otro técnico solicite uno de tus repuestos, aparecerá aquí y recibirás una notificación interna."
            />
          ) : (
            <Table
              columnas={[
                { label: 'Repuesto' },
                { label: 'Comprador' },
                { label: 'Cant.', align: 'right' },
                { label: 'Entrega' },
                { label: 'Recibida' },
                { label: '' },
              ]}
            >
              {recibidasPendientes.map((s) => {
                const pub = repuestoDe(s)
                const comp = tecnicoPorId(s.compradorId)
                return (
                  <Tr key={s.id} onClick={() => navigate(`/solicitudes/${s.id}`)}>
                    <Td>
                      <span className="flex items-center gap-space-sm">
                        <Thumb categoriaId={pub?.categoriaId} imagenUrl={pub?.imagenUrl} size={36} />
                        <span className="min-w-0">
                          <span className="block font-label-md text-label-md text-on-surface truncate max-w-[16rem]">
                            {pub?.nombre}
                          </span>
                          <span className="block font-label-sm text-label-sm text-outline tnum">
                            {pub?.sku}
                          </span>
                        </span>
                      </span>
                    </Td>
                    <Td>
                      <span className="block font-body-sm text-body-sm">{comp?.nombreCorto}</span>
                      <span className="block font-label-sm text-label-sm text-outline">
                        {comp?.taller}
                      </span>
                    </Td>
                    <Td align="right" className="tnum font-semibold">
                      {s.cantidad}
                    </Td>
                    <Td>
                      <Badge tono="info">{ETIQUETA_ENTREGA[s.modalidadEntrega]}</Badge>
                    </Td>
                    <Td>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {fechaHora(s.creadaEn)}
                      </span>
                    </Td>
                    <Td align="right">
                      <Icon name="chevron_right" size={20} className="text-outline" />
                    </Td>
                  </Tr>
                )
              })}
            </Table>
          )}
        </Card>

        <div className="flex flex-col gap-space-lg">
          <Card padded={false}>
            <div className="p-space-lg pb-space-sm">
              <CardTitle
                icon="local_shipping"
                title="Entregas pendientes"
                hint="Lo que debes entregar y lo que vas a recibir."
              />
            </div>
            {entregas.length === 0 ? (
              <EmptyState
                icon="task_alt"
                titulo="Nada pendiente"
                detalle="No tienes entregas por hacer ni por recibir."
              />
            ) : (
              <ul className="divide-y divide-outline-variant/60">
                {entregas.map((s) => {
                  const pub = repuestoDe(s)
                  return (
                    <li key={s.id}>
                      <Link
                        to={`/solicitudes/${s.id}`}
                        className="flex items-start gap-space-sm px-space-lg py-space-md hover:bg-surface-container-low transition-colors"
                      >
                        <Thumb categoriaId={pub?.categoriaId} imagenUrl={pub?.imagenUrl} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="font-label-md text-label-md text-on-surface truncate">
                            {pub?.nombre}
                          </p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {s.vendedorId === usuarioId ? 'Entregas a' : 'Recibes de'}{' '}
                            {
                              tecnicoPorId(
                                s.vendedorId === usuarioId ? s.compradorId : s.vendedorId,
                              )?.nombreCorto
                            }{' '}
                            · {s.cantidad} u.
                          </p>
                          <span className="mt-1 inline-block">
                            <Badge tono={tonoEstado(s.entrega)}>
                              {ETIQUETA_OPERACION[s.entrega]}
                            </Badge>
                          </span>
                        </div>
                        <Icon name="chevron_right" size={20} className="text-outline mt-1" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card padded={false}>
            <div className="p-space-lg pb-space-sm">
              <CardTitle
                icon="notifications"
                title="Actividad reciente"
                action={
                  <Link
                    to="/notificaciones"
                    className="font-label-md text-label-md text-primary hover:underline"
                  >
                    Ver todo
                  </Link>
                }
              />
            </div>
            <ul className="divide-y divide-outline-variant/60">
              {misNotificaciones.slice(0, 4).map((n) => (
                <li
                  key={n.id}
                  className="grid grid-cols-[0.5rem_1fr] gap-x-space-sm px-space-lg py-space-md"
                >
                  <span
                    className={`w-2 h-2 mt-1.5 rounded-full ${n.leida ? 'bg-transparent' : 'bg-primary-container'}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{n.titulo}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      {n.detalle}
                    </p>
                    <p className="font-label-sm text-label-sm text-outline mt-1">
                      {fechaHora(n.fecha)}
                    </p>
                  </div>
                </li>
              ))}
              {misNotificaciones.length === 0 && (
                <li>
                  <EmptyState icon="notifications_off" titulo="Sin notificaciones" />
                </li>
              )}
            </ul>
          </Card>
        </div>
      </div>

      <Card padded={false}>
        <div className="p-space-lg pb-0">
          <CardTitle
            icon="inventory_2"
            title="Mi inventario"
            hint="Resumen de tus publicaciones y su disponibilidad."
            action={
              <Link
                to="/inventario"
                className="font-label-md text-label-md text-primary hover:underline"
              >
                Administrar
              </Link>
            }
          />
        </div>
        {misPublicaciones.length === 0 ? (
          <EmptyState
            icon="inventory_2"
            titulo="Todavía no publicaste repuestos"
            detalle="Registra tus repuestos para que otros técnicos de la red puedan encontrarlos."
            action={
              <Button icon="add_circle" onClick={() => navigate('/inventario/nuevo')}>
                Registrar repuesto
              </Button>
            }
          />
        ) : (
          <Table
            columnas={[
              { label: 'Repuesto' },
              { label: 'Compatibilidad' },
              { label: 'Disp.', align: 'right' },
              { label: 'Reserv.', align: 'right' },
              { label: 'Precio', align: 'right' },
              { label: 'Estado' },
            ]}
          >
            {misPublicaciones.slice(0, 5).map((p) => {
              const est = estadoPublicacion(p)
              return (
                <Tr key={p.id} onClick={() => navigate(`/inventario/${p.id}`)}>
                  <Td>
                    <span className="flex items-center gap-space-sm">
                      <Thumb categoriaId={p.categoriaId} imagenUrl={p.imagenUrl} size={36} />
                      <span className="min-w-0">
                        <span className="block font-label-md text-label-md truncate max-w-[18rem]">
                          {p.nombre}
                        </span>
                        <span className="block font-label-sm text-label-sm text-outline tnum">
                          {p.sku}
                        </span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                      {p.marca} · {p.modelos.join(', ')}
                    </span>
                  </Td>
                  <Td align="right" className="tnum font-semibold">
                    {disponibles(p)}
                  </Td>
                  <Td align="right" className="tnum text-on-surface-variant">
                    {p.cantidadReservada}
                  </Td>
                  <Td align="right" className="tnum font-currency-md text-currency-md">
                    {bs(p.precio)}
                  </Td>
                  <Td>
                    <Badge tono={tonoEstado(est)}>
                      {est === 'disponible'
                        ? 'Disponible'
                        : est === 'reservado'
                          ? 'Reservado'
                          : est === 'agotado'
                            ? 'Agotado'
                            : 'Inactivo'}
                    </Badge>
                  </Td>
                </Tr>
              )
            })}
          </Table>
        )}
        {agotadas > 0 && (
          <div className="px-space-lg py-space-md border-t border-outline-variant">
            <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs">
              <Icon name="info" size={16} className="text-primary" />
              {plural(agotadas, 'publicación', 'publicaciones')} sin unidades disponibles.
              Actualiza la cantidad para volver a recibir solicitudes.
            </p>
          </div>
        )}
      </Card>
    </>
  )
}
