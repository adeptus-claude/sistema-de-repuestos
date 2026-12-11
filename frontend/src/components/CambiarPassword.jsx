import { useState } from 'react'
import { useDemo } from '../context/DemoContext'
import { Alerta, Button, Card, CardTitle, Field, Input } from './ui'

const VACIO = { actual: '', nueva: '', confirmar: '' }

/** Cambio de contraseña con la sesión abierta. Sirve para técnicos y administrador. */
export default function CambiarPassword() {
  const { cambiarPassword } = useDemo()
  const [form, setForm] = useState(VACIO)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const guardar = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.actual) return setError('Escribe tu contraseña actual.')
    if (form.nueva.length < 8) return setError('La contraseña nueva debe tener al menos 8 caracteres.')
    if (form.nueva !== form.confirmar) return setError('Las contraseñas nuevas no coinciden.')
    const r = await cambiarPassword(form.actual, form.nueva)
    if (!r.ok) return setError(r.error)
    setForm(VACIO)
  }

  return (
    <Card>
      <CardTitle icon="lock" title="Cambiar contraseña" />
      <form onSubmit={guardar} className="flex flex-col gap-space-md">
        {error && (
          <Alerta tono="error" titulo="No se pudo cambiar">
            {error}
          </Alerta>
        )}
        <Field label="Contraseña actual" required>
          <Input
            type="password"
            value={form.actual}
            onChange={set('actual')}
            autoComplete="current-password"
          />
        </Field>
        <Field label="Contraseña nueva" required hint="Mínimo 8 caracteres.">
          <Input
            type="password"
            value={form.nueva}
            onChange={set('nueva')}
            autoComplete="new-password"
          />
        </Field>
        <Field label="Repite la contraseña nueva" required>
          <Input
            type="password"
            value={form.confirmar}
            onChange={set('confirmar')}
            autoComplete="new-password"
          />
        </Field>
        <div>
          <Button type="submit" icon="lock_reset" variant="secondary">
            Cambiar contraseña
          </Button>
        </div>
      </form>
    </Card>
  )
}
