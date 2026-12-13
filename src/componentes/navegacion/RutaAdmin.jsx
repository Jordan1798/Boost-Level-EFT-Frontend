import useApp from '../../hooks/useApp.js'
import { Outlet, Navigate, useLocation } from 'react-router'
import EstadoSesionRuta from './EstadoSesionRuta.jsx'

export default function RutaAdmin() {
  const { usuario, estadoSesion, errorSesion, reintentarVerificacion } = useApp()
  const location = useLocation()
  const estadoBloqueante = EstadoSesionRuta({ estadoSesion, errorSesion, reintentarVerificacion })
  if (estadoBloqueante) return estadoBloqueante
  if (usuario?.rol === 'admin') return <Outlet />
  if (usuario?.rol === 'vendedor') {
    const lecturaPermitida = /^\/admin\/(?:productos|productos\/(?!nuevo$)[^/]+|pedidos(?:\/[^/]+)?)$/.test(location.pathname)
    return lecturaPermitida ? <Outlet /> : <Navigate to="/admin/productos" replace />
  }
  return <Navigate to="/login" replace />
}
