import useApp from '../../hooks/useApp.js'
import { Outlet, Navigate, useLocation } from 'react-router'

export default function RutaAdmin() {
  const { usuario } = useApp()
  const location = useLocation()
  if (usuario?.rol === 'admin') return <Outlet />
  if (usuario?.rol === 'vendedor') {
    const lecturaPermitida = /^\/admin\/(?:productos|productos\/(?!nuevo$)[^/]+|pedidos(?:\/[^/]+)?)$/.test(location.pathname)
    return lecturaPermitida ? <Outlet /> : <Navigate to="/admin/productos" replace />
  }
  return <Navigate to="/login" replace />
}
