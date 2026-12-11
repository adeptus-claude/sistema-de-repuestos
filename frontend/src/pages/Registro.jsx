import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { useDemo } from '../context/DemoContext'
import { Alerta, Button, Field, Icon, Input, Select } from '../components/ui'

const COCHABAMBA = [-17.3895, -66.1568]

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

function SelectorUbicacion({ coords, onElegir }) {
  useMapEvents({
    click(e) {
      onElegir([e.latlng.lat, e.latlng.lng])
    },
  })
  return coords ? <Marker position={coords} icon={PIN} /> : null
}

const VACIO = {
  correo: '',
  password: '',
  confirmar: '',
  nombres: '',
  apellidos: '',
  celular: '',
  taller: '',
  direccion: '',
  zonaId: '',
  horario: '',
}

export default function Registro() {
  const navigate = useNavigate()
  const { zonas, cargarZonas, registrarTecnico } = useDemo()
  const [form, setForm] = useState(VACIO)
  const [coords, setCoords] = useState(null)
  const [errores, setErrores] = useState({})
  const [errorServidor, setErrorServidor] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    cargarZonas()
  }, [cargarZonas])

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrores((e) => ({ ...e, [k]: undefined }))
  }

  const validar = () => {
    const e = {}
    if (!form.correo.trim()) e.correo = 'Indica tu correo electrónico.'
    if (form.password.length < 8) e.password = 'Mínimo 8 caracteres.'
    if (form.confirmar !== form.password) e.confirmar = 'Las contraseñas no coinciden.'
    if (!form.nombres.trim()) e.nombres = 'Indica tus nombres.'
    if (!form.apellidos.trim()) e.apellidos = 'Indica tus apellidos.'
    if (!form.celular.trim()) e.celular = 'Indica un celular de contacto.'
    if (!form.taller.trim()) e.taller = 'Indica el nombre de tu taller.'
    if (!form.direccion.trim()) e.direccion = 'Indica la dirección del taller.'
    if (!form.zonaId) e.zonaId = 'Selecciona una zona.'
    if (!form.horario.trim()) e.horario = 'Indica tu horario de atención.'
    if (!coords) e.ubicacion = 'Marca la ubicación de tu taller en el mapa.'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const enviar = async (ev) => {
    ev.preventDefault()
    if (!validar()) return
    setErrorServidor('')
    setEnviando(true)
    const r = await registrarTecnico({
      correo: form.correo.trim(),
      password: form.password,
      nombres: form.nombres.trim(),
      apellidos: form.apellidos.trim(),
      celular: form.celular.trim(),
      taller: form.taller.trim(),
      direccion: form.direccion.trim(),
      zonaId: form.zonaId,
      lat: coords[0],
      lng: coords[1],
      horario: form.horario.trim(),
    })
    setEnviando(false)
    if (!r.ok) return setErrorServidor(r.error)
    navigate('/inicio')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-margin md:p-space-xl bg-surface">
      <div className="w-full max-w-3xl flex flex-col gap-space-lg py-space-xl">
        <div className="flex items-center gap-space-sm">
          <span className="w-9 h-9 rounded bg-primary-container flex items-center justify-center">
            <Icon name="memory" size={22} className="text-on-primary" />
          </span>
          <span className="font-headline-md text-headline-md text-on-surface">RepuestoTech</span>
        </div>

        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            Crea tu cuenta de técnico
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-space-xs">
            Publica tus repuestos y accede al catálogo de toda la red.
          </p>
        </div>

        {errorServidor && (
          <Alerta tono="error" titulo="No se pudo crear la cuenta">
            {errorServidor}
          </Alerta>
        )}

        <form onSubmit={enviar} className="flex flex-col gap-space-lg">
          <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
            <Field label="Correo electrónico" required error={errores.correo}>
              <Input
                type="email"
                value={form.correo}
                onChange={(e) => set('correo', e.target.value)}
                placeholder="tecnico@taller.bo"
                autoComplete="username"
              />
            </Field>
            <Field label="Celular" required error={errores.celular}>
              <Input
                value={form.celular}
                onChange={(e) => set('celular', e.target.value)}
                placeholder="+591 7XXXXXXX"
              />
            </Field>
            <Field label="Contraseña" required error={errores.password} hint="Mínimo 8 caracteres.">
              <Input
                type="password"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <Field label="Confirmar contraseña" required error={errores.confirmar}>
              <Input
                type="password"
                value={form.confirmar}
                onChange={(e) => set('confirmar', e.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <Field label="Nombres" required error={errores.nombres}>
              <Input value={form.nombres} onChange={(e) => set('nombres', e.target.value)} />
            </Field>
            <Field label="Apellidos" required error={errores.apellidos}>
              <Input value={form.apellidos} onChange={(e) => set('apellidos', e.target.value)} />
            </Field>
            <Field label="Nombre del taller" required error={errores.taller} className="sm:col-span-2">
              <Input
                value={form.taller}
                onChange={(e) => set('taller', e.target.value)}
                placeholder="Ej.: ElectroFix Express"
              />
            </Field>
            <Field label="Dirección" required error={errores.direccion} className="sm:col-span-2">
              <Input value={form.direccion} onChange={(e) => set('direccion', e.target.value)} />
            </Field>
            <Field label="Zona" required error={errores.zonaId}>
              <Select value={form.zonaId} onChange={(e) => set('zonaId', e.target.value)}>
                <option value="">Selecciona una zona</option>
                {zonas.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Horario de atención"
              required
              error={errores.horario}
              hint="Ej.: Lun a Sáb, 09:00 - 19:00"
            >
              <Input value={form.horario} onChange={(e) => set('horario', e.target.value)} />
            </Field>
          </div>

          <div className="flex flex-col gap-space-xs">
            <span className="font-label-md text-label-md text-on-surface-variant">
              Ubicación de tu taller <span className="text-error">*</span>
            </span>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Haz clic en el mapa para marcar dónde está tu puesto. Los demás técnicos lo verán
              en el mapa de la red.
            </p>
            <div
              className={`h-72 rounded-lg overflow-hidden border ${errores.ubicacion ? 'border-error' : 'border-outline-variant'}`}
            >
              <MapContainer center={COCHABAMBA} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  attribution='&copy; Colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <SelectorUbicacion coords={coords} onElegir={setCoords} />
              </MapContainer>
            </div>
            {errores.ubicacion && (
              <span className="font-body-sm text-body-sm text-error flex items-center gap-1">
                <Icon name="error" size={14} />
                {errores.ubicacion}
              </span>
            )}
          </div>

          <div className="flex items-center gap-space-sm">
            <Button type="submit" icon="person_add" disabled={enviando}>
              {enviando ? 'Creando cuenta...' : 'Crear mi cuenta'}
            </Button>
            <Link to="/" className="font-label-md text-label-md text-on-surface-variant hover:underline">
              Ya tengo cuenta, iniciar sesión
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
