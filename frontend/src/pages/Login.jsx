import { lazy, Suspense, useState } from 'react'
import { useDemo } from '../context/DemoContext'
import { Alerta, Button, Field, Icon, Input } from '../components/ui'
import { coincideMedia } from '../lib/movimiento'

const Celular3D = lazy(() => import('../components/Celular3D'))

// Cuentas de demostración: permiten mostrar el flujo desde los dos lados.
const CUENTAS_DEMO = [
  { correo: 'carlos.mamani@demo.bo', rol: 'Vendedor en el flujo del demo', taller: 'ElectroFix Express — Uyustus, La Paz' },
  { correo: 'roberto.vargas@demo.bo', rol: 'Comprador en el flujo del demo', taller: 'MóvilServ Vargas — Eloy Salmón, La Paz' },
]

export default function Login() {
  const { iniciarSesion, reiniciarDemo } = useDemo()
  const [correo, setCorreo] = useState('carlos.mamani@demo.bo')
  const [clave, setClave] = useState('demo1234')
  const [error, setError] = useState('')
  // El panel de marca solo existe en pantallas grandes; en móvil no se descarga el visor.
  const panelVisible = coincideMedia('(min-width: 1024px)')

  const enviar = (e) => {
    e.preventDefault()
    setError('')
    if (!correo.trim()) return setError('Ingresa tu correo electrónico.')
    if (!clave.trim()) return setError('Ingresa tu contraseña.')
    const r = iniciarSesion(correo)
    if (!r.ok) setError(r.error)
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Panel de marca */}
      <div className="hidden lg:flex flex-col justify-between bg-inverse-surface text-inverse-on-surface p-space-xl">
        <div className="flex items-center gap-space-sm">
          <span className="w-9 h-9 rounded bg-primary-container flex items-center justify-center">
            <Icon name="memory" size={22} className="text-on-primary" />
          </span>
          <span className="font-headline-md text-headline-md">RepuestoTech</span>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-space-lg min-h-0 py-space-md">
          <div className="max-w-md flex flex-col gap-space-sm">
            <h1 className="font-headline-xl text-headline-xl">
              La red de repuestos entre técnicos de Bolivia
            </h1>
            <p className="font-body-lg text-body-lg text-inverse-on-surface/80">
              Consulta el inventario de otros talleres, ubica el puesto más cercano y
              coordina la entrega sin perder tiempo en llamadas.
            </p>
          </div>

          <div className="flex-1 min-h-[180px] -my-space-sm">
            {panelVisible && (
              <Suspense fallback={null}>
                <Celular3D />
              </Suspense>
            )}
          </div>

          <ul className="grid sm:grid-cols-2 gap-x-space-lg gap-y-space-sm max-w-xl">
            {[
              { icon: 'manage_search', t: 'Catálogo compartido', d: 'Busca por repuesto, marca, modelo o zona.' },
              { icon: 'distance', t: 'Mapa de talleres', d: 'Qué técnico tiene la pieza y a qué distancia.' },
              { icon: 'swap_horiz', t: 'Solicitudes y reservas', d: 'El vendedor acepta y las unidades quedan reservadas.' },
              { icon: 'handshake', t: 'Pago y negociación presenciales', d: 'La plataforma no procesa pagos.' },
            ].map((f) => (
              <li key={f.t} className="flex items-start gap-space-sm">
                <span className="w-8 h-8 rounded bg-white/10 flex items-center justify-center shrink-0">
                  <Icon name={f.icon} size={18} className="text-tertiary-fixed" />
                </span>
                <div>
                  <p className="font-headline-sm text-headline-sm">{f.t}</p>
                  <p className="font-body-sm text-body-sm text-inverse-on-surface/70">{f.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-space-xs">
          <p className="font-label-sm text-label-sm text-inverse-on-surface/50 uppercase tracking-wider">
            Proyecto académico · Versión de demostración con datos ficticios
          </p>
          <p className="font-label-sm text-label-sm text-inverse-on-surface/40">
            Modelo 3D «Samsung Galaxy S21 Ultra» de{' '}
            <a
              href="https://sketchfab.com/DatSketch"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-inverse-on-surface/70"
            >
              DatSketch
            </a>
            , bajo licencia{' '}
            <a
              href="http://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-inverse-on-surface/70"
            >
              CC BY 4.0
            </a>
            .
          </p>
        </div>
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

          {error && <Alerta tono="error" titulo="No se pudo iniciar sesión">{error}</Alerta>}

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
