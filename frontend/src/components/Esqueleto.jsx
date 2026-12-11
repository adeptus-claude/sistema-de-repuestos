/** Bloque gris con brillo: ocupa el lugar de algo que todavía está cargando. */
function Hueso({ className = '' }) {
  return <span className={`esqueleto block rounded-md ${className}`} aria-hidden="true" />
}

export function EsqueletoPagina() {
  return (
    <div role="status" aria-label="Cargando" className="flex flex-col gap-space-lg">
      <Hueso className="h-8 w-56 max-w-full" />
      <div className="grid grid-cols-2 gap-space-lg lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Hueso key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Hueso className="h-72 rounded-xl" />
    </div>
  )
}

/** La forma de la aplicación mientras se recupera la sesión guardada. */
export function EsqueletoApp() {
  return (
    <div className="min-h-screen bg-surface">
      <div className="fixed inset-y-0 left-0 w-64 bg-inverse-surface hidden lg:block" />
      <div className="lg:pl-64">
        <div className="h-16 bg-surface-container-lowest border-b border-outline-variant/60" />
        <div className="px-margin md:px-margin-tablet lg:px-space-lg py-space-lg max-w-[1600px] mx-auto">
          <EsqueletoPagina />
        </div>
      </div>
    </div>
  )
}
