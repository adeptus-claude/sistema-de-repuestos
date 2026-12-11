import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useDemo } from './context/DemoContext'
import { EsqueletoApp } from './components/Esqueleto'
import AppLayout from './layout/AppLayout'
import Login from './pages/Login'
import OlvidePassword from './pages/OlvidePassword'
import RestablecerPassword from './pages/RestablecerPassword'
import Inicio from './pages/Inicio'
import Catalogo from './pages/Catalogo'
import DetalleRepuesto from './pages/DetalleRepuesto'
import EnviarSolicitud from './pages/EnviarSolicitud'
import PerfilTecnico from './pages/PerfilTecnico'
import MiInventario from './pages/MiInventario'
import FormularioRepuesto from './pages/FormularioRepuesto'
import Solicitudes from './pages/Solicitudes'
import DetalleSolicitud from './pages/DetalleSolicitud'
import Operaciones from './pages/Operaciones'
import DetalleOperacion from './pages/DetalleOperacion'
import Notificaciones from './pages/Notificaciones'

// El mapa y el panel de administración pesan bastante: se descargan aparte, para
// que la primera pantalla abra antes.
const cargarMapa = () => import('./pages/MapaTecnicos')
const cargarEditarPerfil = () => import('./pages/EditarPerfil')
const MapaTecnicos = lazy(cargarMapa)
const EditarPerfil = lazy(cargarEditarPerfil)
const Registro = lazy(() => import('./pages/Registro'))
const deAdmin = (nombre) =>
  lazy(() => import('./pages/admin/index.js').then((m) => ({ default: m[nombre] })))
const AdminLayout = deAdmin('AdminLayout')
const AdminReportes = deAdmin('AdminReportes')
const AdminTecnicos = deAdmin('AdminTecnicos')
const AdminCategorias = deAdmin('AdminCategorias')
const AdminPublicaciones = deAdmin('AdminPublicaciones')
const AdminSolicitudes = deAdmin('AdminSolicitudes')
const AdminOperaciones = deAdmin('AdminOperaciones')
const AdminCalificaciones = deAdmin('AdminCalificaciones')
const AdminCuenta = deAdmin('AdminCuenta')

function AppAdmin() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminReportes />} />
        <Route path="tecnicos" element={<AdminTecnicos />} />
        <Route path="categorias" element={<AdminCategorias />} />
        <Route path="publicaciones" element={<AdminPublicaciones />} />
        <Route path="solicitudes" element={<AdminSolicitudes />} />
        <Route path="operaciones" element={<AdminOperaciones />} />
        <Route path="calificaciones" element={<AdminCalificaciones />} />
        <Route path="cuenta" element={<AdminCuenta />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}

function AppTecnico() {
  // Con la app ya en uso se adelanta la descarga, para que el mapa abra al instante.
  useEffect(() => {
    const id = setTimeout(() => {
      cargarMapa().catch(() => {})
      cargarEditarPerfil().catch(() => {})
    }, 3000)
    return () => clearTimeout(id)
  }, [])

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/inicio" replace />} />
        <Route path="/inicio" element={<Inicio />} />

        <Route path="/buscar" element={<Catalogo />} />
        <Route path="/repuesto/:id" element={<DetalleRepuesto />} />
        <Route path="/repuesto/:id/solicitar" element={<EnviarSolicitud />} />

        <Route path="/mapa" element={<MapaTecnicos />} />
        <Route path="/tecnicos/:id" element={<PerfilTecnico />} />
        <Route path="/perfil/editar" element={<EditarPerfil />} />

        <Route path="/inventario" element={<MiInventario />} />
        <Route path="/inventario/nuevo" element={<FormularioRepuesto modo="nuevo" />} />
        <Route path="/inventario/:id" element={<DetalleRepuesto />} />
        <Route path="/inventario/:id/editar" element={<FormularioRepuesto modo="editar" />} />

        <Route path="/solicitudes" element={<Solicitudes />} />
        <Route path="/solicitudes/:id" element={<DetalleSolicitud />} />

        <Route path="/operaciones" element={<Operaciones />} />
        <Route path="/operaciones/:id" element={<DetalleOperacion />} />

        <Route path="/notificaciones" element={<Notificaciones />} />

        <Route path="*" element={<Navigate to="/inicio" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  const { usuario, restaurando } = useDemo()

  if (restaurando) return <EsqueletoApp />
  if (!usuario) {
    return (
      <Suspense fallback={<EsqueletoApp />}>
        <Routes>
          <Route path="/registro" element={<Registro />} />
          <Route path="/olvide-password" element={<OlvidePassword />} />
          <Route path="/restablecer" element={<RestablecerPassword />} />
          <Route path="*" element={<Login />} />
        </Routes>
      </Suspense>
    )
  }
  if (usuario.rol === 'admin') {
    return (
      <Suspense fallback={<EsqueletoApp />}>
        <AppAdmin />
      </Suspense>
    )
  }
  return <AppTecnico />
}
