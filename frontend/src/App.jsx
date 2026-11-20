import { Navigate, Route, Routes } from 'react-router-dom'
import { useDemo } from './context/DemoContext'
import AppLayout from './layout/AppLayout'
import AdminLayout from './layout/AdminLayout'
import Login from './pages/Login'
import Registro from './pages/Registro'
import OlvidePassword from './pages/OlvidePassword'
import RestablecerPassword from './pages/RestablecerPassword'
import Inicio from './pages/Inicio'
import Catalogo from './pages/Catalogo'
import DetalleRepuesto from './pages/DetalleRepuesto'
import EnviarSolicitud from './pages/EnviarSolicitud'
import MapaTecnicos from './pages/MapaTecnicos'
import PerfilTecnico from './pages/PerfilTecnico'
import MiInventario from './pages/MiInventario'
import FormularioRepuesto from './pages/FormularioRepuesto'
import Solicitudes from './pages/Solicitudes'
import DetalleSolicitud from './pages/DetalleSolicitud'
import Operaciones from './pages/Operaciones'
import DetalleOperacion from './pages/DetalleOperacion'
import Notificaciones from './pages/Notificaciones'
import AdminReportes from './pages/admin/AdminReportes'
import AdminTecnicos from './pages/admin/AdminTecnicos'
import AdminCategorias from './pages/admin/AdminCategorias'
import AdminPublicaciones from './pages/admin/AdminPublicaciones'
import AdminSolicitudes from './pages/admin/AdminSolicitudes'
import AdminOperaciones from './pages/admin/AdminOperaciones'
import AdminCalificaciones from './pages/admin/AdminCalificaciones'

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
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}

function AppTecnico() {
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
  const { usuario } = useDemo()

  if (!usuario) {
    return (
      <Routes>
        <Route path="/registro" element={<Registro />} />
        <Route path="/olvide-password" element={<OlvidePassword />} />
        <Route path="/restablecer" element={<RestablecerPassword />} />
        <Route path="*" element={<Login />} />
      </Routes>
    )
  }
  if (usuario.rol === 'admin') return <AppAdmin />
  return <AppTecnico />
}
