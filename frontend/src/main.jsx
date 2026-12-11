import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { DemoProvider } from './context/DemoContext'
import { ErrorBoundary } from './components/ErrorBoundary'
import App from './App'
import './index.css'

// Si se publicó una versión nueva con la página abierta, sus archivos cambiaron de
// nombre: se recarga una vez para tomar los nuevos.
window.addEventListener('vite:preloadError', (e) => {
  const ultima = Number(sessionStorage.getItem('repuestotech.recarga') || 0)
  if (Date.now() - ultima < 60_000) return
  e.preventDefault()
  sessionStorage.setItem('repuestotech.recarga', String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <DemoProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </DemoProvider>
    </ErrorBoundary>
  </StrictMode>,
)
