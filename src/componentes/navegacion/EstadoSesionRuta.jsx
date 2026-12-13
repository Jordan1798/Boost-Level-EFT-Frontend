import { Link } from 'react-router'

export default function EstadoSesionRuta({ estadoSesion, errorSesion, reintentarVerificacion }) {
  if (estadoSesion === 'verificando' || estadoSesion === 'cerrando') {
    return (
      <main className="container py-5 text-center" aria-live="polite">
        <p role="status">{estadoSesion === 'cerrando' ? 'Cerrando sesión…' : 'Verificando sesión…'}</p>
      </main>
    )
  }
  if (estadoSesion === 'error') {
    return (
      <main className="container py-5 text-center d-flex flex-column align-items-center gap-3" aria-live="polite">
        <p role="alert">{errorSesion?.mensaje || 'No fue posible verificar la sesión.'}</p>
        <button type="button" onClick={reintentarVerificacion}>Reintentar</button>
        <Link to="/login">Volver a iniciar sesión</Link>
      </main>
    )
  }
  return null
}
