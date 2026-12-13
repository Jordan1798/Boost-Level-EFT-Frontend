import { useParams, useNavigate } from 'react-router'
import useApp from '../../hooks/useApp.js'

import NoEncontrado from '../../componentes/ui/NoEncontrado.jsx'
import PageTitle from '../../componentes/ui/PageTitle.jsx'
import UsuarioForm from '../../componentes/formularios/UsuarioForm.jsx'

export default function UsuarioFormPage() {
  const { id } = useParams()
  const { estado, servicios, notificar, apiMode, apiEstado } = useApp()
  const navigate = useNavigate()
  const u = estado.usuarios.find((x) => x.id === id)
  if (id && !u && apiMode && apiEstado?.cargando) {
    return <main className="container py-5" role="status">Cargando usuario…</main>
  }
  if (id && !u) return <NoEncontrado titulo="Usuario no encontrado" />
  function guardar(datos) {
    const result = servicios.guardarUsuario(datos, id || null)
    const completar = (resuelto) => {
      if (!resuelto.ok) return resuelto
      notificar(resuelto, 'Usuario guardado.')
      navigate('/admin/usuarios')
      return resuelto
    }
    return result && typeof result.then === 'function' ? result.then(completar) : completar(result)
  }
  return (
    <>
      <PageTitle eyebrow="USUARIOS" titulo={id ? 'Editar usuario' : 'Nuevo usuario'} />
      <section className="panel">
        <UsuarioForm
          key={id ? `${id}-${u?.id || ''}` : 'nuevo'}
          inicial={u}
          onGuardar={guardar}
          textoBoton={apiMode ? 'Guardar usuario' : 'Guardar cliente'}
          apiMode={apiMode}
          adminMode={apiMode}
        />
      </section>
    </>
  )
}
