import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import { Alerta, Button, Field, Icon, Input } from '../components/ui'

export default function RestablecerPassword() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const { restablecerPassword } = useDemo()

  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (password !== confirmar) return setError('Las contraseñas no coinciden.')
    setEnviando(true)
    const r = await restablecerPassword(token, password)
    setEnviando(false)
    if (!r.ok) return setError(r.error)
    navigate('/inicio')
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
            Elige una contraseña nueva
          </h1>
        </div>

        {!token ? (
          <Alerta tono="error" titulo="Enlace incompleto">
            Este enlace no incluye el código de recuperación. Solicita uno nuevo desde "¿Olvidaste
            tu contraseña?" en el inicio de sesión.
          </Alerta>
        ) : (
          <>
            {error && (
              <Alerta tono="error" titulo="No se pudo cambiar la contraseña">
                {error}
              </Alerta>
            )}
            <form onSubmit={enviar} className="flex flex-col gap-space-md">
              <Field label="Contraseña nueva" required hint="Mínimo 8 caracteres.">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
              <Field label="Confirmar contraseña" required>
                <Input
                  type="password"
                  value={confirmar}
                  onChange={(e) => setConfirmar(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
              <Button type="submit" icon="lock_reset" className="w-full h-10" disabled={enviando}>
                {enviando ? 'Guardando...' : 'Guardar nueva contraseña'}
              </Button>
            </form>
          </>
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
