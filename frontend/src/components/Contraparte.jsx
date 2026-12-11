import { Link } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { enlaceWhatsapp } from '../lib/whatsapp'
import { Card, CardTitle, Icon, Reputacion } from './ui'

/** Botón que abre WhatsApp con el mensaje ya escrito. No aparece si el celular no sirve. */
export function BotonWhatsapp({ tecnico, mensaje, children = 'Escribir por WhatsApp' }) {
  const enlace = enlaceWhatsapp(tecnico?.celular, mensaje)
  if (!enlace) return null
  return (
    <a
      href={enlace}
      target="_blank"
      rel="noopener noreferrer"
      className="interactivo inline-flex items-center justify-center gap-space-xs min-h-9 px-4 py-1 rounded-md bg-[#047857] text-white font-label-md text-label-md text-center hover:bg-[#065f46]"
    >
      <Icon name="chat" size={18} />
      {children}
    </a>
  )
}

/** Datos de la otra persona de la solicitud u operación, con contacto directo. */
export default function Contraparte({ tecnico, rol, mensaje }) {
  const { zonaPorId } = useDemo()
  return (
    <Card>
      <CardTitle icon="person" title={rol} />
      <div className="flex flex-col gap-space-xs">
        <span className="font-headline-sm text-headline-sm text-on-surface">{tecnico?.taller}</span>
        <span className="font-body-sm text-body-sm text-on-surface-variant">
          {tecnico?.nombreCorto}
        </span>
        <Reputacion reputacion={tecnico?.reputacion} />
        {[
          { icono: 'location_on', texto: zonaPorId(tecnico?.zonaId)?.nombre },
          { icono: 'schedule', texto: tecnico?.horario },
          { icono: 'call', texto: tecnico?.celular },
        ].map((d) => (
          <span
            key={d.icono}
            className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-space-xs tnum"
          >
            <Icon name={d.icono} size={16} className="text-outline" />
            {d.texto}
          </span>
        ))}
        <div className="flex flex-col gap-space-sm mt-space-sm">
          <BotonWhatsapp tecnico={tecnico} mensaje={mensaje} />
          <Link
            to={`/tecnicos/${tecnico?.id}`}
            className="font-label-md text-label-md text-primary hover:underline flex items-center gap-space-xs w-fit"
          >
            <Icon name="person" size={16} />
            Ver perfil completo
          </Link>
        </div>
      </div>
    </Card>
  )
}
