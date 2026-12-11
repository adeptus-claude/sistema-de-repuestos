import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import CambiarPassword from '../components/CambiarPassword'
import {
  CamposHorario,
  errorHorario,
  HORARIO_INICIAL,
  leerHorario,
  MapaUbicacion,
  textoHorario,
} from '../components/DatosDelTaller'
import { Alerta, Button, Card, CardTitle, Field, Input, PageHeader, Select } from '../components/ui'

const OBLIGATORIOS = {
  nombres: 'Indica tus nombres.',
  apellidos: 'Indica tus apellidos.',
  celular: 'Indica un celular de contacto.',
  taller: 'Indica el nombre de tu taller.',
  direccion: 'Indica la dirección del taller.',
  zonaId: 'Selecciona una zona.',
}

export default function EditarPerfil() {
  const navigate = useNavigate()
  const { usuario, usuarioId, zonas, actualizarPerfil } = useDemo()
  const [form, setForm] = useState(() =>
    Object.fromEntries(Object.keys(OBLIGATORIOS).map((k) => [k, usuario[k] || ''])),
  )
  const [horario, setHorario] = useState(() => leerHorario(usuario.horario) || HORARIO_INICIAL)
  const [coords, setCoords] = useState(usuario.coords)
  const [errores, setErrores] = useState({})
  const [errorServidor, setErrorServidor] = useState('')
  const perfil = `/tecnicos/${usuarioId}`

  const campo = (k) => ({
    value: form[k],
    onChange: (e) => {
      setForm({ ...form, [k]: e.target.value })
      setErrores({ ...errores, [k]: undefined })
    },
  })

  const guardar = async (ev) => {
    ev.preventDefault()
    setErrorServidor('')
    const e = {}
    for (const [k, texto] of Object.entries(OBLIGATORIOS)) if (!form[k].trim()) e[k] = texto
    if (!e.celular && form.celular.replace(/\D/g, '').length < 8) {
      e.celular = 'El celular debe tener al menos 8 dígitos.'
    }
    if (errorHorario(horario)) e.horario = errorHorario(horario)
    setErrores(e)
    if (Object.keys(e).length) return

    const r = await actualizarPerfil({
      ...form,
      horario: textoHorario(horario),
      lat: coords[0],
      lng: coords[1],
    })
    if (!r.ok) return setErrorServidor(r.error)
    navigate(perfil)
  }

  return (
    <>
      <PageHeader
        titulo="Editar perfil"
        descripcion="Estos datos los ven los demás técnicos para ubicarte, escribirte y acordar las entregas."
      />

      <div className="grid grid-cols-1 gap-space-lg xl:grid-cols-3 items-start">
        <Card className="xl:col-span-2">
          <CardTitle icon="store" title="Tus datos y tu taller" />
          <form onSubmit={guardar} className="flex flex-col gap-space-lg">
            {errorServidor && (
              <Alerta tono="error" titulo="No se pudo guardar">
                {errorServidor}
              </Alerta>
            )}
            <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
              <Field label="Nombres" required error={errores.nombres}>
                <Input {...campo('nombres')} autoComplete="given-name" />
              </Field>
              <Field label="Apellidos" required error={errores.apellidos}>
                <Input {...campo('apellidos')} autoComplete="family-name" />
              </Field>
              <Field
                label="Celular"
                required
                error={errores.celular}
                hint="Te escribirán por WhatsApp a este número."
              >
                <Input {...campo('celular')} type="tel" autoComplete="tel" />
              </Field>
              <Field label="Correo electrónico" hint="Con este correo inicias sesión. No se puede cambiar.">
                <Input value={usuario.correo} disabled />
              </Field>
              <Field label="Nombre del taller" required error={errores.taller}>
                <Input {...campo('taller')} />
              </Field>
              <Field label="Zona" required error={errores.zonaId}>
                <Select {...campo('zonaId')}>
                  <option value="">Selecciona una zona</option>
                  {zonas.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.nombre}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Dirección"
                required
                error={errores.direccion}
                className="sm:col-span-2"
              >
                <Input {...campo('direccion')} />
              </Field>
            </div>

            <CamposHorario
              valor={horario}
              onChange={setHorario}
              error={errores.horario}
              aviso={leerHorario(usuario.horario) ? '' : `Hoy figura: "${usuario.horario}".`}
            />
            <MapaUbicacion coords={coords} onElegir={setCoords} />

            <div className="flex flex-wrap gap-space-sm">
              <Button type="submit" icon="save">
                Guardar cambios
              </Button>
              <Button variant="secondary" onClick={() => navigate(perfil)}>
                Cancelar
              </Button>
            </div>
          </form>
        </Card>
        <CambiarPassword />
      </div>
    </>
  )
}
