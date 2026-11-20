import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { Alerta, Button, Field, Icon, Input } from '../components/ui'

export default function OlvidePassword() {
  const { solicitarRecuperacion } = useDemo()
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enlace, setEnlace] = useState('')

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    if (!correo.trim()) return setError('Ingresa tu correo electrónico.')
    setEnviando(true)
    const r = await solicitarRecuperacion(correo.trim())
    setEnviando(false)
    if (!r.ok) return setError(r.error)
    setEnlace(`${window.location.origin}/restablecer?token=${r.token}`)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-margin md:p-space-xl bg-surface">
      <div className="w-full max-w-md flex flex-col gap-space-lg">
        <div className="flex items-center gap-space-sm">
          <span className="w-9 h-9 rounded bg-primary-container flex items-center justify-center">
            <Icon name="memory" size={22} className="text-on-primary" />
          </span>
          <span className="font-headline-md text-headline-md text-on-surface">RepuestoTech</span>
        </div>

        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            Recuperar contraseña
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-space-xs">
            Ingresa el correo de tu cuenta y te generamos un enlace para elegir una contraseña
            nueva.
          </p>
        </div>

        {error && (
          <Alerta tono="error" titulo="No se pudo continuar">
            {error}
          </Alerta>
        )}

        {enlace ? (
          <div className="flex flex-col gap-space-md">
            <Alerta tono="exito" titulo="Enlace generado">
              Esta es la versión de demostración: el enlace no se envía por correo, se muestra
              aquí directamente (también quedó registrado en la consola del backend).
            </Alerta>
            <div className="border border-outline-variant rounded-lg bg-surface-container-lowest p-space-md break-all font-label-sm text-label-sm text-on-surface">
              {enlace}
            </div>
            <Button icon="lock_reset" onClick={() => (window.location.href = enlace)}>
              Ir a restablecer mi contraseña
            </Button>
          </div>
        ) : (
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
            <Button type="submit" icon="send" className="w-full h-10" disabled={enviando}>
              {enviando ? 'Enviando...' : 'Generar enlace de recuperación'}
            </Button>
          </form>
        )}

        <Link
          to="/"
          className="self-center font-label-md text-label-md text-outline hover:text-on-surface-variant transition-colors"
        >
          Volver a iniciar sesión
        </Link>
      </div>
    </div>
  )
}
