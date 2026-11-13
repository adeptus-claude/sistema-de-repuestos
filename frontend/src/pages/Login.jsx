import { useState } from 'react'
import { useDemo } from '../context/DemoContext'
import { Alerta, Button, Field, Icon, Input } from '../components/ui'
import Carrusel from '../components/Carrusel'

// Cuentas de demostración: permiten mostrar el flujo desde los dos lados.
const CUENTAS_DEMO = [
  {
    correo: 'carlos.mamani@demo.bo',
    rol: 'Vendedor en el flujo del demo',
    taller: 'ElectroFix Express — Uyustus, La Paz',
  },
  {
    correo: 'roberto.vargas@demo.bo',
    rol: 'Comprador en el flujo del demo',
    taller: 'MóvilServ Vargas — Eloy Salmón, La Paz',
  },
]

function Diapositiva({ etiqueta, titulo, texto, imagen, alt, fondo }) {
  return (
    <div className={`h-full w-full flex flex-col justify-between p-space-lg ${fondo}`}>
      <div className="flex flex-col gap-space-xs">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-tertiary-fixed">
          {etiqueta}
        </span>
        <h2 className="font-headline-lg text-headline-lg text-inverse-on-surface max-w-sm">
          {titulo}
        </h2>
        <p className="font-body-sm text-body-sm text-inverse-on-surface/75 max-w-sm">{texto}</p>
      </div>
      <div className="flex-1 flex items-center justify-center min-h-0 py-space-sm">
        <img
          src={imagen}
          alt={alt}
          className="max-h-full max-w-[60%] object-contain drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]"
        />
      </div>
    </div>
  )
}

const SLIDES = [
  {
    titulo: 'Catálogo compartido',
    contenido: (
      <Diapositiva
        etiqueta="Inventario de la red"
        titulo="Pantallas, baterías y placas de toda la red"
        texto="Consulta en un solo lugar lo que tienen publicado los demás talleres, con precio y disponibilidad al día."
        imagen="/repuestos/pantalla.png"
        alt="Módulo de pantalla con cable flex"
        fondo="bg-gradient-to-br from-[#1b2a44] to-[#0d1726]"
      />
    ),
  },
  {
    titulo: 'Repuestos por categoría',
    contenido: (
      <Diapositiva
        etiqueta="Búsqueda por compatibilidad"
        titulo="Filtra por marca, modelo y zona"
        texto="Encuentra la pieza exacta para el equipo que tienes en el banco, y mira qué técnico la tiene más cerca."
        imagen="/repuestos/camara.png"
        alt="Módulo de cámara trasera"
        fondo="bg-gradient-to-br from-[#16304f] to-[#0b1a2c]"
      />
    ),
  },
  {
    titulo: 'Reservas',
    contenido: (
      <Diapositiva
        etiqueta="Solicitudes y entrega"
        titulo="Reserva la pieza antes de cruzar la ciudad"
        texto="El vendedor acepta la solicitud y las unidades quedan apartadas. El pago y la negociación siguen siendo presenciales."
        imagen="/repuestos/bateria.png"
        alt="Batería de repuesto con conector"
        fondo="bg-gradient-to-br from-[#1d2b40] to-[#0e1a28]"
      />
    ),
  },
]

export default function Login() {
  const { iniciarSesion, reiniciarDemo } = useDemo()
  const [correo, setCorreo] = useState('carlos.mamani@demo.bo')
  const [clave, setClave] = useState('demo1234')
  const [error, setError] = useState('')

  const enviar = (e) => {
    e.preventDefault()
    setError('')
    if (!correo.trim()) return setError('Ingresa tu correo electrónico.')
    if (!clave.trim()) return setError('Ingresa tu contraseña.')
    const r = iniciarSesion(correo)
    if (!r.ok) setError(r.error)
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr]">
      {/* Panel de marca */}
      <div className="hidden lg:flex flex-col bg-inverse-surface text-inverse-on-surface p-space-xl gap-space-lg">
        <div className="flex items-center gap-space-sm">
          <span className="w-9 h-9 rounded bg-primary-container flex items-center justify-center">
            <Icon name="memory" size={22} className="text-on-primary" />
          </span>
          <span className="font-headline-md text-headline-md">RepuestoTech</span>
        </div>

        <h1 className="font-headline-xl text-headline-xl max-w-lg">
          La red de repuestos entre técnicos de Bolivia
        </h1>

        <Carrusel slides={SLIDES} className="flex-1 min-h-[260px] border border-white/10" />

        <ul className="grid grid-cols-2 gap-x-space-lg gap-y-space-sm">
          {[
            { icon: 'inventory_2', t: 'Inventario al día' },
            { icon: 'distance', t: 'Talleres cercanos' },
            { icon: 'swap_horiz', t: 'Reservas confirmadas' },
            { icon: 'handshake', t: 'Pago presencial' },
          ].map((f) => (
            <li key={f.t} className="flex items-center gap-space-sm">
              <span className="w-8 h-8 rounded bg-white/10 flex items-center justify-center shrink-0">
                <Icon name={f.icon} size={18} className="text-tertiary-fixed" />
              </span>
              <span className="font-label-md text-label-md">{f.t}</span>
            </li>
          ))}
        </ul>

        <p className="font-label-sm text-label-sm text-inverse-on-surface/50 uppercase tracking-wider">
          Proyecto académico · Versión de demostración con datos ficticios
        </p>
      </div>

      {/* Formulario */}
      <div className="flex items-center justify-center p-margin md:p-space-xl bg-surface">
        <div className="w-full max-w-md flex flex-col gap-space-lg">
          <div className="lg:hidden flex items-center gap-space-sm">
            <span className="w-9 h-9 rounded bg-primary-container flex items-center justify-center">
              <Icon name="memory" size={22} className="text-on-primary" />
            </span>
            <span className="font-headline-md text-headline-md text-on-surface">RepuestoTech</span>
          </div>

          <div>
            <h2 className="font-headline-lg text-headline-lg text-on-surface">Iniciar sesión</h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-space-xs">
              Accede con la cuenta de tu taller para consultar el catálogo de la red.
            </p>
          </div>

          {error && (
            <Alerta tono="error" titulo="No se pudo iniciar sesión">
              {error}
            </Alerta>
          )}

          <form onSubmit={enviar} className="flex flex-col gap-space-md">
            <Field label="Correo electrónico" required>
              <Input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tecnico@taller.bo"
                autoComplete="username"
              />
            </Field>
            <Field label="Contraseña" required hint="En el demo cualquier contraseña es válida.">
              <Input
                type="password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </Field>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant cursor-pointer">
                <input type="checkbox" className="accent-[#2563eb]" defaultChecked />
                Mantener sesión abierta
              </label>
              <span className="font-body-sm text-body-sm text-outline">
                ¿Olvidaste tu contraseña?
              </span>
            </div>
            <Button type="submit" icon="login" className="w-full h-10">
              Entrar al sistema
            </Button>
          </form>

          <div className="border border-outline-variant rounded-lg bg-surface-container-lowest p-space-md flex flex-col gap-space-sm">
            <p className="font-label-md text-label-md uppercase tracking-wider text-secondary">
              Cuentas de demostración
            </p>
            {CUENTAS_DEMO.map((c) => (
              <button
                key={c.correo}
                type="button"
                onClick={() => {
                  setCorreo(c.correo)
                  setError('')
                }}
                className="flex items-start gap-space-sm text-left px-space-sm py-space-sm rounded hover:bg-surface-container-low transition-colors"
              >
                <Icon name="account_circle" size={20} className="text-primary mt-0.5" />
                <div className="min-w-0">
                  <p className="font-label-md text-label-md text-on-surface">{c.correo}</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{c.rol}</p>
                  <p className="font-label-sm text-label-sm text-outline truncate">{c.taller}</p>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={reiniciarDemo}
            className="self-center flex items-center gap-space-xs font-label-md text-label-md text-outline hover:text-on-surface-variant transition-colors"
          >
            <Icon name="restart_alt" size={16} />
            Reiniciar los datos del demo
          </button>
        </div>
      </div>
    </div>
  )
}
