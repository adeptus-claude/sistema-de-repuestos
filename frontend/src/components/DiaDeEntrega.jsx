import { useState } from 'react'
import { useDemo } from '../context/DemoContext'
import { diaLargo, proximosDias } from '../lib/horario'
import { BotonWhatsapp } from './Contraparte'
import { Alerta, Button, Field, Select, Textarea } from './ui'

/**
 * Acuerdo del día de entrega: el comprador propone y el vendedor confirma o
 * define otro. Solo se ofrecen días en que el taller atiende; la hora la
 * conversan por WhatsApp.
 */
export default function DiaDeEntrega({ solicitud, vendedor, otro, soyVendedor, mensaje }) {
  const { guardarCoordinacion } = useDemo()
  const actual = solicitud.coordinacion
  const acordado = solicitud.entrega === 'en_proceso'
  const [editando, setEditando] = useState(!actual)
  const [fecha, setFecha] = useState('')
  const [observaciones, setObservaciones] = useState(actual?.observaciones || '')
  const [error, setError] = useState('')
  const dias = proximosDias(vendedor?.horario)

  const guardar = async (dia) => {
    setError('')
    if (!dia) return setError('Elige un día.')
    const r = await guardarCoordinacion(solicitud.id, { fecha: dia, observaciones })
    if (!r.ok) return setError(r.error)
    setEditando(false)
  }

  const cuando = actual && `${diaLargo(actual.fecha)}${actual.hora ? `, ${actual.hora}` : ''}`

  return (
    <div className="flex flex-col gap-space-md">
      {!actual ? (
        <Alerta tono="aviso" titulo="Falta acordar el día">
          {soyVendedor
            ? `${otro?.nombreCorto} puede proponer un día. Si prefieres, defínelo tú.`
            : 'Propón un día en que el taller atienda. El vendedor lo confirma o te sugiere otro.'}
        </Alerta>
      ) : acordado ? (
        <Alerta tono="exito" titulo={`Día acordado: ${cuando}`}>
          {actual.hora ? 'Si algo cambia, avísale' : 'Acuerden la hora'} por WhatsApp. El taller
          atiende {vendedor?.horario}.
        </Alerta>
      ) : (
        <Alerta tono="aviso" titulo={`Día propuesto: ${cuando}`}>
          {soyVendedor
            ? `${otro?.nombreCorto} espera que confirmes este día o elijas otro.`
            : 'Falta que el vendedor lo confirme. Te llegará un aviso.'}
        </Alerta>
      )}

      {error && (
        <Alerta tono="error" titulo="No se pudo guardar">
          {error}
        </Alerta>
      )}

      {actual?.observaciones && !editando && (
        <p className="font-body-md text-body-md text-on-surface-variant whitespace-pre-line">
          <strong className="text-on-surface">Indicaciones:</strong> {actual.observaciones}
        </p>
      )}

      {editando ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            guardar(fecha)
          }}
          className="flex flex-col gap-space-md"
        >
          <Field label="Día de entrega" required hint={`El taller atiende ${vendedor?.horario}.`}>
            <Select value={fecha} onChange={(e) => setFecha(e.target.value)}>
              <option value="">Elige un día</option>
              {dias.map((d) => (
                <option key={d} value={d}>
                  {diaLargo(d)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Indicaciones" hint="Opcional. Referencias del lugar o datos para el envío.">
            <Textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              rows={2}
            />
          </Field>
          <div className="flex flex-wrap gap-space-sm">
            <Button type="submit" icon="event_available">
              {soyVendedor ? 'Definir este día' : 'Proponer este día'}
            </Button>
            {actual && (
              <Button variant="secondary" onClick={() => setEditando(false)}>
                Volver
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-space-sm">
          {soyVendedor && !acordado && (
            <Button variant="success" icon="check" onClick={() => guardar(actual.fecha)}>
              Confirmar este día
            </Button>
          )}
          <Button variant="secondary" icon="edit_calendar" onClick={() => setEditando(true)}>
            {soyVendedor ? 'Elegir otro día' : 'Proponer otro día'}
          </Button>
          {acordado && (
            <BotonWhatsapp tecnico={otro} mensaje={mensaje}>
              Acordar la hora por WhatsApp
            </BotonWhatsapp>
          )}
        </div>
      )}
    </div>
  )
}
