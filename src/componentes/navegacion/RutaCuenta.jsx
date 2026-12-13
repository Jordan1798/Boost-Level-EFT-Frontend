import { Navigate, Outlet } from 'react-router'
import useApp from '../../hooks/useApp.js'
import EstadoSesionRuta from './EstadoSesionRuta.jsx'

export default function RutaCuenta() {
  const { usuario, estadoSesion, errorSesion, reintentarVerificacion } = useApp()
  const estadoBloqueante = EstadoSesionRuta({ estadoSesion, errorSesion, reintentarVerificacion })
  if (estadoBloqueante) return estadoBloqueante
  return usuario && ['admin', 'vendedor', 'cliente'].includes(usuario.rol)
    ? <Outlet />
    : <Navigate to="/login" replace />
}
