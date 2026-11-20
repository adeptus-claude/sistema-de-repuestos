import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { Alerta, Button, Field, Icon, Input } from '../components/ui'

// Cuentas de demostración: permiten mostrar el flujo desde los dos lados.
const CUENTAS_DEMO = [
  {
    correo: 'carlos.mamani@demo.bo',
    rol: 'Vendedor en el flujo del demo',
    taller: 'ElectroFix Express — La Cancha, Cochabamba',
  },
  {
    correo: 'roberto.vargas@demo.bo',
    rol: 'Comprador en el flujo del demo',
    taller: 'MóvilServ Vargas — Av. Heroínas, Cochabamba',
  },
  {
    correo: 'admin@repuestosmoviles.bo',
    rol: 'Administrador',
    taller: 'Panel de administración',
  },
]

export default function Login() {
  const { iniciarSesion, reiniciarDemo } = useDemo()
  const [correo, setCorreo] = useState('carlos.mamani@demo.bo')
  const [clave, setClave] = useState('demo1234')
  const [mostrarClave, setMostrarClave] = useState(false)
  const [error, setError] = useState('')

  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    if (!correo.trim()) return setError('Ingresa tu correo electrónico.')
    if (!clave.trim()) return setError('Ingresa tu contraseña.')
    setEnviando(true)
    const r = await iniciarSesion(correo, clave)
    setEnviando(false)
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

        <div className="flex-1 flex flex-col justify-center gap-space-lg max-w-lg">
          <h1 className="font-headline-xl text-headline-xl">
            La red de repuestos entre técnicos de Bolivia
          </h1>
          <p className="font-body-lg text-body-lg text-inverse-on-surface/80">
            Consulta el inventario de otros talleres, ubica el puesto más cercano y coordina la
            entrega sin perder tiempo en llamadas.
          </p>

          <ul className="flex flex-col gap-space-md">
            {[
              {
                icon: 'manage_search',
                t: 'Catálogo compartido',
                d: 'Busca por repuesto, marca, modelo o zona.',
              },
              {
                icon: 'distance',
                t: 'Mapa de talleres',
                d: 'Mira qué técnico tiene la pieza y a qué distancia.',
              },
              {
                icon: 'swap_horiz',
                t: 'Solicitudes y reservas',
                d: 'El vendedor acepta y las unidades quedan apartadas.',
              },
              {
                icon: 'handshake',
                t: 'Pago y negociación presenciales',
                d: 'La plataforma no procesa pagos.',
              },
            ].map((f) => (
              <li key={f.t} className="flex items-start gap-space-sm">
                <span className="w-9 h-9 rounded bg-white/10 flex items-center justify-center shrink-0">
                  <Icon name={f.icon} size={20} className="text-tertiary-fixed" />
                </span>
                <div>
                  <p className="font-headline-sm text-headline-sm">{f.t}</p>
                  <p className="font-body-sm text-body-sm text-inverse-on-surface/70">{f.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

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
            <Field label="Contraseña" required hint="Cuentas de demostración: demo1234">
              <div className="relative flex items-center">
                <Input
                  type={mostrarClave ? 'text' : 'password'}
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarClave((v) => !v)}
                  className="absolute right-space-sm text-outline hover:text-on-surface-variant transition-colors"
                  aria-label={mostrarClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  <Icon name={mostrarClave ? 'visibility_off' : 'visibility'} size={18} />
                </button>
              </div>
            </Field>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant cursor-pointer">
                <input type="checkbox" className="accent-[#2563eb]" defaultChecked />
                Mantener sesión abierta
              </label>
              <Link
                to="/olvide-password"
                className="font-body-sm text-body-sm text-primary hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <Button type="submit" icon="login" className="w-full h-10" disabled={enviando}>
              {enviando ? 'Entrando...' : 'Entrar al sistema'}
            </Button>
          </form>

          <p className="text-center font-body-sm text-body-sm text-on-surface-variant">
            ¿Eres técnico y no tienes cuenta?{' '}
            <Link to="/registro" className="text-primary font-semibold hover:underline">
              Regístrate aquí
            </Link>
          </p>

          <div className="border border-outline-variant rounded-lg bg-surface-container-lowest p-space-md flex flex-col gap-space-sm">
            <p className="font-label-md text-label-md uppercase tracking-wider text-secondary">
              Cuentas de demostración
            </p>
            {CUENTAS_DEMO.map((c) => {
              const elegida = correo === c.correo
              return (
                <button
                  key={c.correo}
                  type="button"
                  aria-pressed={elegida}
                  onClick={() => {
                    setCorreo(c.correo)
                    setError('')
                  }}
                  className={`interactivo flex items-start gap-space-sm text-left px-space-sm py-space-sm rounded-md border ${
                    elegida
                      ? 'border-primary-container bg-primary-fixed/40'
                      : 'border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low hover:border-outline'
                  }`}
                >
                  <Icon name="account_circle" size={20} className="text-primary mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-label-md text-label-md text-on-surface">{c.correo}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">{c.rol}</p>
                    <p className="font-label-sm text-label-sm text-outline truncate">{c.taller}</p>
                  </div>
                  {elegida && (
                    <Icon name="check_circle" size={20} fill className="text-primary mt-0.5 inline-block check-aparece" />
                  )}
                </button>
              )
            })}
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
