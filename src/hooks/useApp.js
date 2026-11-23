import { useContext } from 'react'
import TiendaContext from '../contexto/TiendaContext.js'
import SesionContext from '../contexto/SesionContext.js'
import { crearServicios } from '../services/tienda.service.js'
import { crearServiciosApi } from '../services/api.tienda.service.js'
import { fallo } from '../domain/errores.js'

export default function useApp() {
  const tienda = useContext(TiendaContext)
  const sesion = useContext(SesionContext)
  const servicios = tienda.apiMode
    ? crearServiciosApi(tienda.repo, {
        usuario: sesion.usuario,
        cargarDatosApi: tienda.cargarDatosApi,
        actualizarPrivado: tienda.actualizarPrivado,
        actualizarSesion: sesion.actualizarSesion,
      })
    : crearServicios(tienda.repo, { usuarioId: () => sesion.usuario?.id || null })
  function notificar(result, mensaje) {
    if (result && typeof result.then === 'function') {
      return result.then((resuelto) => notificar(resuelto, mensaje))
    }
    tienda.setAviso(
      result.ok ? { tipo: 'success', mensaje } : { tipo: 'danger', mensaje: result.error.mensaje },
    )
    return result
  }
  function reset() {
    if (tienda.apiMode) {
      return { ok: false, error: { codigo: 'NO_DISPONIBLE', mensaje: 'El restablecimiento demo está desactivado en modo API.' } }
    }
    const salida = sesion.logout()
    if (!salida.ok) return notificar(salida)
    try {
      tienda.repo.restablecer()
      return notificar({ ok: true }, 'La demostración volvió a sus datos iniciales.')
    } catch (error) {
      return notificar(fallo(error))
    }
  }
  return { ...tienda, ...sesion, servicios, notificar, reset }
}
