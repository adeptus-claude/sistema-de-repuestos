import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Field, Icon, Input, Select } from './ui'

const COCHABAMBA = [-17.3895, -66.1568]
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export const HORARIO_INICIAL = { desdeDia: 'Lun', hastaDia: 'Sáb', abre: '09:00', cierra: '19:00' }

/** Con este formato el sistema sabe qué días puede ofrecer para las entregas. */
export function textoHorario({ desdeDia, hastaDia, abre, cierra }) {
  const dias = desdeDia === hastaDia ? desdeDia : `${desdeDia} a ${hastaDia}`
  return `${dias}, ${abre} - ${cierra}`
}

/** Lo contrario de `textoHorario`; `null` si fue escrito a mano con otro formato. */
export function leerHorario(texto) {
  const m = String(texto ?? '').match(
    /^(\S+?)(?: a (\S+?))?, (\d{1,2}:\d{2}) - (\d{1,2}:\d{2})$/,
  )
  if (!m || !DIAS.includes(m[1]) || (m[2] && !DIAS.includes(m[2]))) return null
  return {
    desdeDia: m[1],
    hastaDia: m[2] || m[1],
    abre: m[3].padStart(5, '0'),
    cierra: m[4].padStart(5, '0'),
  }
}

export function errorHorario({ abre, cierra }) {
  if (!abre || !cierra) return 'Indica a qué hora abres y cierras.'
  if (cierra <= abre) return 'La hora de cierre debe ser posterior a la de apertura.'
}

function Error({ children }) {
  if (!children) return null
  return (
    <span className="font-body-sm text-body-sm text-error flex items-center gap-1">
      <Icon name="error" size={14} />
      {children}
    </span>
  )
}

export function CamposHorario({ valor, onChange, error, aviso }) {
  const set = (k) => (e) => onChange({ ...valor, [k]: e.target.value })
  return (
    <fieldset className="flex flex-col gap-space-xs">
      <legend className="font-label-md text-label-md text-on-surface-variant mb-space-xs">
        Horario de atención <span className="text-error">*</span>
      </legend>
      <p className="font-body-sm text-body-sm text-on-surface-variant">
        Las entregas solo se podrán acordar en los días en que atiendes. {aviso}
      </p>
      <div className="grid grid-cols-2 gap-space-md sm:grid-cols-4">
        {[
          { k: 'desdeDia', label: 'Desde' },
          { k: 'hastaDia', label: 'Hasta' },
        ].map((c) => (
          <Field key={c.k} label={c.label}>
            <Select value={valor[c.k]} onChange={set(c.k)}>
              {DIAS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </Select>
          </Field>
        ))}
        <Field label="Abre">
          <Input type="time" value={valor.abre} onChange={set('abre')} />
        </Field>
        <Field label="Cierra">
          <Input type="time" value={valor.cierra} onChange={set('cierra')} />
        </Field>
      </div>
      <Error>{error}</Error>
    </fieldset>
  )
}

const PIN = L.divIcon({
  className: '',
  html: `<span style="
    display:flex;align-items:center;justify-content:center;
    width:32px;height:32px;border-radius:9999px;
    background:#213145;color:#fff;border:3px solid #ffffff;
    box-shadow:0 2px 6px rgba(15,23,42,.35);"></span>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
})

function Marcador({ coords, onElegir }) {
  useMapEvents({
    click(e) {
      onElegir([e.latlng.lat, e.latlng.lng])
    },
  })
  return coords ? <Marker position={coords} icon={PIN} /> : null
}

export function MapaUbicacion({ coords, onElegir, error }) {
  return (
    <div className="flex flex-col gap-space-xs">
      <span className="font-label-md text-label-md text-on-surface-variant">
        Ubicación de tu taller <span className="text-error">*</span>
      </span>
      <p className="font-body-sm text-body-sm text-on-surface-variant">
        Toca el mapa para marcar dónde está tu puesto. Los demás técnicos lo verán en el mapa de la
        red.
      </p>
      <div
        className={`h-72 rounded-lg overflow-hidden border ${error ? 'border-error' : 'border-outline-variant'}`}
      >
        <MapContainer
          center={coords || COCHABAMBA}
          zoom={coords ? 15 : 13}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; Colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marcador coords={coords} onElegir={onElegir} />
        </MapContainer>
      </div>
      <Error>{error}</Error>
    </div>
  )
}
