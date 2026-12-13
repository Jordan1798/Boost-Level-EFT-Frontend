import useApp from '../hooks/useApp.js'
import { useNavigate, Link } from 'react-router'
import PageTitle from '../componentes/ui/PageTitle.jsx'
import UsuarioForm from '../componentes/formularios/UsuarioForm.jsx'

export default function RegistroPage() {
  const { servicios, notificar, registrar, apiMode } = useApp()
  const navigate = useNavigate()
  function completar(result, datos) {
    if (result.ok) {
      notificar(result, apiMode ? `Cuenta creada. Bienvenido, ${result.data.nombre}.` : 'Cuenta creada. Ya puedes iniciar sesión.')
      navigate(apiMode ? '/productos' : '/login', { state: { correo: datos.correo } })
    }
    return result
  }
  function guardar(datos) {
    if (apiMode) return registrar(datos).then((result) => completar(result, datos))
    return completar(servicios.registrar(datos), datos)
  }
  return (
    <div className="container page-section">
      <div className="form-page">
        <PageTitle eyebrow="BIENVENIDO A LA COMUNIDAD" titulo="Tu cuenta. Tu siguiente nivel.">
          <p>Obtén un 20 % de descuento en tus compras al iniciar sesión con tu correo institucional @duoc.cl.</p>
        </PageTitle>
        <div className="panel">
          <UsuarioForm onGuardar={guardar} apiMode={apiMode} />
        </div>
        <p className="text-secondary mt-4">
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </div>
    </div>
  )
}
