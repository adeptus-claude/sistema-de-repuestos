import { useDemo } from '../../context/DemoContext'
import CambiarPassword from '../../components/CambiarPassword'
import { PageHeader } from '../../components/ui'

export default function AdminCuenta() {
  const { usuario } = useDemo()
  return (
    <>
      <PageHeader titulo="Mi cuenta" descripcion={`Administrador · ${usuario?.correo}`} />
      <div className="max-w-xl">
        <CambiarPassword />
      </div>
    </>
  )
}
