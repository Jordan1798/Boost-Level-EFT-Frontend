import { useState } from 'react'
import ErrorMensaje from '../ui/ErrorMensaje.jsx'
import Campo from '../ui/Campo.jsx'
import Direccion from './Direccion.jsx'
import Icono from '../ui/Icono.jsx'
import { errorRun } from '../../domain/validaciones.js'

const vacio = {
  run: '',
  nombre: '',
  apellidos: '',
  correo: '',
  fechaNacimiento: '',
  claveDemo: '',
  confirmacion: '',
  regionId: '',
  comunaId: '',
  direccion: '',
  rol: 'cliente',
}
export default function UsuarioForm({ inicial = {}, onGuardar, textoBoton, apiMode = false, adminMode = false }) {
  const [datos, setDatos] = useState(() => ({
    ...vacio,
    ...Object.fromEntries(Object.entries(inicial).map(([key, value]) => [key, value ?? ''])),
    confirmacion: inicial.claveDemo || '',
  }))
  const [error, setError] = useState(null)
  const [runTocado, setRunTocado] = useState(false)
  function enviar(e) {
    e.preventDefault()
    if (!inicial.id) {
      const runError = errorRun(datos.run)
      if (runError) {
        setRunTocado(true)
        setError({ mensaje: 'Revisa los campos indicados.', campos: { run: runError } })
        return
      }
    }
    const actualizarError = (result) => setError(result.ok ? null : result.error)
    const result = onGuardar(datos)
    if (result && typeof result.then === 'function') void result.then(actualizarError)
    else actualizarError(result)
  }
  const campos = [
    ['run', 'RUN', 'text', 12],
    ['nombre', 'Nombre', 'text', 50],
    ['apellidos', 'Apellidos', 'text', 100],
    ['correo', 'Correo electrónico', 'email', 100],
    ['fechaNacimiento', 'Fecha de nacimiento', 'date'],
    ['claveDemo', apiMode ? 'Contraseña (mínimo 12 caracteres)' : 'Clave de demostración', 'password', apiMode ? 72 : 10],
    ['confirmacion', apiMode ? 'Confirmar contraseña' : 'Confirmar clave', 'password', apiMode ? 72 : 10],
  ].filter(([key]) => !adminMode || !inicial.id || !['claveDemo', 'confirmacion'].includes(key))
  return (
    <form onSubmit={enviar} noValidate>
      <ErrorMensaje error={error} />
      <p className="microcopy mb-4">
        {apiMode
          ? 'La contraseña debe tener al menos 12 caracteres. El RUN admite puntos y guion; se verifica el dígito, no la identidad.'
          : 'Usa exclusivamente datos y claves ficticias. El RUN admite puntos y guion; se verifica el dígito, no la identidad.'}
      </p>
      <div className="row">
        {campos.map(([key, label, type, maxLength]) => (
          <div key={key} className={key === 'run' ? 'col-12' : 'col-md-6'}>
            <Campo
              nombre={key}
              label={label}
              type={type}
              maxLength={maxLength}
              readOnly={Boolean(inicial.id) && key === 'run'}
              value={datos[key]}
              onChange={(e) => {
                setDatos({ ...datos, [key]: e.target.value })
                setError(null)
                if (key === 'run') setRunTocado(true)
              }}
              error={error?.campos?.[key] || (key === 'run' && runTocado && !inicial.id ? errorRun(datos.run) : null)}
              autoComplete={type === 'password' ? 'new-password' : 'off'}
            />
          </div>
        ))}
      </div>
      {adminMode && (
        <Campo nombre="rol" label="Rol" error={error?.campos.rol}>
          {(props) => (
            <select
              {...props}
              className="form-select"
              value={String(datos.rol || 'cliente').toUpperCase()}
              onChange={(e) => setDatos({ ...datos, rol: e.target.value })}
            >
              <option value="CLIENTE">CLIENTE</option>
              <option value="VENDEDOR">VENDEDOR</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          )}
        </Campo>
      )}
      <Direccion valores={datos} onChange={setDatos} errores={error?.campos} />
      <button className="btn btn-boost" type="submit">
        {textoBoton || (apiMode ? 'Crear cuenta' : 'Crear cuenta demo')} <Icono nombre="flecha" />
      </button>
    </form>
  )
}
