import { Navigate, Outlet } from 'react-router'
import useApp from '../../hooks/useApp.js'

export default function RutaCuenta() {
  const { usuario } = useApp()
  return usuario && ['admin', 'vendedor', 'cliente'].includes(usuario.rol)
    ? <Outlet />
    : <Navigate to="/login" replace />
}
