import { useState } from 'react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useNavigate } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { Badge, Button, Card, EmptyState, Icon, PageHeader } from '../components/ui'
import { fechaHora } from '../lib/format'

const ICONO = {
  solicitud_recibida: { i: 'swap_horiz', tono: 'aviso' },
  solicitud_aceptada: { i: 'check_circle', tono: 'exito' },
  solicitud_rechazada: { i: 'cancel', tono: 'error' },
  solicitud_cancelada: { i: 'undo', tono: 'error' },
  coordinacion_actualizada: { i: 'local_shipping', tono: 'info' },
  operacion_finalizada: { i: 'task_alt', tono: 'exito' },
  calificacion_recibida: { i: 'star', tono: 'aviso' },
}

const FONDO = {
  exito: 'bg-[#ecfdf5] text-[#065f46]',
  aviso: 'bg-[#fffbeb] text-[#92400e]',
  error: 'bg-[#fef2f2] text-[#991b1b]',
  info: 'bg-surface-container text-primary',
}

export default function Notificaciones() {
  const navigate = useNavigate()
  const { misNotificaciones, noLeidas, marcarLeida, marcarTodasLeidas } = useDemo()
  const [filtro, setFiltro] = useState('todas')
  const [avisos] = useAutoAnimate()

  const lista =
    filtro === 'no_leidas' ? misNotificaciones.filter((n) => !n.leida) : misNotificaciones

  const abrir = (n) => {
    marcarLeida(n.id, true)
    if (n.refSolicitudId) navigate(`/solicitudes/${n.refSolicitudId}`)
    else if (n.refOperacionId) navigate(`/operaciones/${n.refOperacionId}`)
  }

  return (
    <>
      <PageHeader
        titulo="Notificaciones"
        descripcion="Avisos internos de la plataforma sobre solicitudes, coordinación y operaciones. No se envían por WhatsApp, SMS ni correo."
        acciones={
          noLeidas > 0 && (
            <Button variant="secondary" icon="mark_email_read" onClick={marcarTodasLeidas}>
              Marcar todas como leídas
            </Button>
          )
        }
      />

      <Card padded={false}>
        <div className="flex items-center justify-between gap-space-md px-space-lg pt-space-md border-b border-outline-variant flex-wrap">
          <div className="flex items-center gap-space-xs">
            {[
              { id: 'todas', label: 'Todas', n: misNotificaciones.length },
              { id: 'no_leidas', label: 'Sin leer', n: noLeidas },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltro(f.id)}
                className={`flex items-center gap-space-xs px-space-md h-10 font-label-md text-label-md border-b-2 -mb-px transition-colors ${
                  filtro === f.id
                    ? 'border-primary-container text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {f.label}
                <span className="font-label-sm text-label-sm text-outline tnum">({f.n})</span>
              </button>
            ))}
          </div>
        </div>

        {lista.length === 0 ? (
          <EmptyState
            icon="notifications_off"
            titulo={filtro === 'no_leidas' ? 'No tienes avisos sin leer' : 'Sin notificaciones'}
            detalle="Aquí aparecerán los avisos cuando recibas solicitudes o cambie el estado de una operación."
          />
        ) : (
          <ul ref={avisos} className="divide-y divide-outline-variant/60">
            {lista.map((n) => {
              const meta = ICONO[n.tipo] || { i: 'notifications', tono: 'info' }
              return (
                <li
                  key={n.id}
                  className={`flex items-start gap-space-md px-space-lg py-space-md transition-colors ${
                    n.leida ? '' : 'bg-surface-container-low/60'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${FONDO[meta.tono]}`}
                  >
                    <Icon name={meta.i} size={20} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-space-sm flex-wrap">
                      <p className="font-headline-sm text-headline-sm text-on-surface">
                        {n.titulo}
                      </p>
                      {!n.leida && <Badge tono="info">Nueva</Badge>}
                    </div>
                    <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
                      {n.detalle}
                    </p>
                    <p className="font-label-sm text-label-sm text-outline mt-space-xs">
                      {fechaHora(n.fecha)}
                    </p>
                  </div>

                  <div className="flex items-center gap-space-xs shrink-0">
                    <Button
                      variant="ghost"
                      icon={n.leida ? 'mark_email_unread' : 'mark_email_read'}
                      title={n.leida ? 'Marcar como no leída' : 'Marcar como leída'}
                      onClick={() => marcarLeida(n.id, !n.leida)}
                    />
                    {(n.refSolicitudId || n.refOperacionId) && (
                      <Button variant="secondary" icon="open_in_new" onClick={() => abrir(n)}>
                        Abrir
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </>
  )
}
