import { Navigate, Route, Routes } from 'react-router-dom'
import { useDemo } from './context/DemoContext'
import AppLayout from './layout/AppLayout'
import Login from './pages/Login'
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

export default function App() {
  const { usuario } = useDemo()

  if (!usuario) return <Login />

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
