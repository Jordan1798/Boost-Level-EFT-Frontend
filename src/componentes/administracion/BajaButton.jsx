import { useState } from 'react'
import Confirmacion from '../ui/Confirmacion.jsx'

export default function BajaButton({ activo = true, nombre, onBaja, onActivar, onDesactivar = onBaja, deshabilitado = false }) {
  const [confirmar, setConfirmar] = useState(false)
  const accion = activo ? onDesactivar : onActivar
  const verbo = activo ? 'Desactivar' : 'Activar'
  return (
    <>
      <button className={`btn btn-sm ${activo ? 'btn-outline-danger' : 'btn-outline-success'}`} disabled={deshabilitado || !accion} onClick={() => setConfirmar(true)}>
        {verbo}
      </button>
      {confirmar && (
        <Confirmacion
          titulo={`¿${verbo.toLowerCase()} ${nombre}?`}
          onCancelar={() => setConfirmar(false)}
          onConfirmar={() => {
            accion()
            setConfirmar(false)
          }}
        >
          {activo
            ? 'Esta acción retira el registro de uso activo y conserva sus relaciones e historial.'
            : 'El registro volverá a estar activo si cumple las condiciones de publicación.'}
        </Confirmacion>
      )}
    </>
  )
}
