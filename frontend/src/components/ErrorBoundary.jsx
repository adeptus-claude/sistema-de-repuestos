import { Component } from 'react'

// Sin esto, cualquier error de render deja la pantalla completamente en blanco
// (React desmonta el árbol) sin ningún indicio de qué pasó.
export class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Error de render capturado:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 24, fontFamily: 'monospace', whiteSpace: 'pre-wrap', color: '#991b1b' }}>
        <h1 style={{ fontSize: 18, marginBottom: 12 }}>Ocurrió un error al mostrar la página</h1>
        <p style={{ marginBottom: 8 }}>{String(this.state.error?.message || this.state.error)}</p>
        <pre style={{ fontSize: 12, opacity: 0.8 }}>{this.state.error?.stack}</pre>
      </div>
    )
  }
}
