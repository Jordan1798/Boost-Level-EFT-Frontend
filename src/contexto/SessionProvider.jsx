import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import TiendaContext from './TiendaContext.js'

import { crearStorage } from '../repositories/storage.adapter.js'
import { leerSesion, iniciarSesion, cerrarSesion } from '../services/sesion.service.js'
import { boostLevelApi } from '../api/boostlevel.api.js'
import {
  guardarTokens,
  leerAccessToken,
  leerRefreshToken,
  guardarUsuario,
  limpiarTokens,
} from '../api/session.tokens.js'
import { mapearUsuario } from '../api/mappers.js'
import { invalidarRespuestasSesion, mensajeApi } from '../api/http.js'

import SesionContext from './SesionContext.js'

const rolesPermitidos = new Set(['admin', 'vendedor', 'cliente'])

function validarPerfil(respuesta) {
  const usuario = mapearUsuario(respuesta)
  if (!usuario?.id || !rolesPermitidos.has(usuario.rol) || respuesta?.activo !== true) {
    throw new Error('El perfil autenticado no está activo o no tiene un rol válido.')
  }
  return usuario
}

export default function SessionProvider({ children, sessionStorage, apiMode = false }) {
  const { repo, estado, cargarDatosApi } = useContext(TiendaContext)
  const [storage] = useState(() => sessionStorage || crearStorage(() => window.sessionStorage))
  const [sesion, setSesion] = useState(() => leerSesion(storage))
  const [usuarioApi, setUsuarioApi] = useState(null)
  const [estadoSesion, setEstadoSesion] = useState(() =>
    apiMode && (leerAccessToken() || leerRefreshToken()) ? 'verificando' : 'anonima',
  )
  const [errorSesion, setErrorSesion] = useState(null)
  const [intentoVerificacion, setIntentoVerificacion] = useState(0)
  const operacionSesionRef = useRef(0)
  const usuario = apiMode
    ? usuarioApi
    : estado.usuarios.find((u) => u.id === sesion.usuarioId && u.activo) || null

  useEffect(() => {
    if (!apiMode) return undefined
    const operacion = ++operacionSesionRef.current
    let vigente = true
    const tieneTokens = Boolean(leerAccessToken() || leerRefreshToken())

    if (!tieneTokens) {
      limpiarTokens()
      setUsuarioApi(null)
      setEstadoSesion('anonima')
      setErrorSesion(null)
      void cargarDatosApi(null)
      return () => { vigente = false }
    }

    setUsuarioApi(null)
    setEstadoSesion('verificando')
    setErrorSesion(null)
    void (async () => {
      try {
        const perfil = validarPerfil(await boostLevelApi.obtenerMiPerfil())
        if (!vigente || operacionSesionRef.current !== operacion) return
        guardarUsuario(perfil)
        setUsuarioApi(perfil)
        setEstadoSesion('autenticada')
        await cargarDatosApi(perfil)
      } catch (error) {
        if (!vigente || operacionSesionRef.current !== operacion) return
        const detalle = mensajeApi(error)
        if (detalle.status === 401 || detalle.status === 403) limpiarTokens()
        setUsuarioApi(null)
        setErrorSesion(detalle)
        setEstadoSesion(detalle.status === 401 || detalle.status === 403 ? 'anonima' : 'error')
        if (detalle.status === 401 || detalle.status === 403) void cargarDatosApi(null)
      }
    })()
    return () => { vigente = false }
  }, [apiMode, intentoVerificacion, cargarDatosApi])

  const reintentarVerificacion = useCallback(() => {
    setIntentoVerificacion((valor) => valor + 1)
  }, [])

  function login(correo, clave) {
    if (!apiMode) {
      const result = iniciarSesion(repo, storage, correo, clave)
      if (result.ok) setSesion({ usuarioId: result.data.id, error: null })
      return result
    }
    const operacion = ++operacionSesionRef.current
    invalidarRespuestasSesion()
    limpiarTokens()
    setUsuarioApi(null)
    setEstadoSesion('verificando')
    setErrorSesion(null)
    return (async () => {
      try {
        const tokens = await boostLevelApi.login(correo, clave)
        if (operacionSesionRef.current !== operacion) return { ok: false, obsoleta: true }
        guardarTokens(tokens)
        const perfil = validarPerfil(await boostLevelApi.obtenerMiPerfil())
        if (operacionSesionRef.current !== operacion) return { ok: false, obsoleta: true }
        guardarUsuario(perfil)
        setUsuarioApi(perfil)
        setEstadoSesion('autenticada')
        await cargarDatosApi(perfil)
        return { ok: true, data: perfil }
      } catch (error) {
        if (operacionSesionRef.current !== operacion) return { ok: false, obsoleta: true }
        limpiarTokens()
        setUsuarioApi(null)
        setEstadoSesion('anonima')
        const detalle = mensajeApi(error)
        setErrorSesion(null)
        return { ok: false, error: { codigo: 'ACCESO_DENEGADO', ...detalle } }
      }
    })()
  }

  function logout() {
    if (!apiMode) {
      const result = cerrarSesion(storage)
      if (result.ok) setSesion({ usuarioId: null, error: null })
      return result
    }
    const operacion = ++operacionSesionRef.current
    invalidarRespuestasSesion()
    setUsuarioApi(null)
    setEstadoSesion('cerrando')
    setErrorSesion(null)
    return (async () => {
      let resultado = { ok: true }
      try {
        await boostLevelApi.logout()
      } catch (error) {
        resultado = { ok: false, error: { codigo: 'SESION_INVALIDA', ...mensajeApi(error) } }
      } finally {
        if (operacionSesionRef.current === operacion) {
          limpiarTokens()
          setUsuarioApi(null)
          setEstadoSesion('anonima')
          await cargarDatosApi(null)
        }
      }
      return resultado
    })()
  }

  function registrar(datos) {
    if (!apiMode) return { ok: false, error: { codigo: 'NO_DISPONIBLE', mensaje: 'Registro API no está activo.' } }
    const operacion = ++operacionSesionRef.current
    invalidarRespuestasSesion()
    limpiarTokens()
    setUsuarioApi(null)
    setEstadoSesion('verificando')
    setErrorSesion(null)
    return (async () => {
      try {
        const tokens = await boostLevelApi.registrar(datos)
        if (operacionSesionRef.current !== operacion) return { ok: false, obsoleta: true }
        guardarTokens(tokens)
        const perfil = validarPerfil(await boostLevelApi.obtenerMiPerfil())
        if (operacionSesionRef.current !== operacion) return { ok: false, obsoleta: true }
        const usuarioRegistrado = {
          ...perfil,
          run: datos.run,
          apellidos: datos.apellidos,
          fechaNacimiento: datos.fechaNacimiento,
          regionId: datos.regionId,
          comunaId: datos.comunaId,
          direccion: datos.direccion,
        }
        guardarUsuario(usuarioRegistrado)
        setUsuarioApi(usuarioRegistrado)
        setEstadoSesion('autenticada')
        await cargarDatosApi(usuarioRegistrado)
        return { ok: true, data: usuarioRegistrado }
      } catch (error) {
        if (operacionSesionRef.current !== operacion) return { ok: false, obsoleta: true }
        limpiarTokens()
        setUsuarioApi(null)
        setEstadoSesion('anonima')
        const detalle = mensajeApi(error)
        setErrorSesion(detalle)
        return { ok: false, error: { codigo: detalle.status === 409 ? 'DUPLICADO' : 'VALIDACION', ...detalle } }
      }
    })()
  }

  function actualizarSesion(usuarioActualizado) {
    if (!apiMode || estadoSesion !== 'autenticada' || !usuarioActualizado) return
    guardarUsuario(usuarioActualizado)
    setUsuarioApi((actual) => ({ ...actual, ...usuarioActualizado, rol: actual.rol, activo: actual.activo }))
  }

  return (
    <SesionContext.Provider
      value={{
        usuario,
        estadoSesion: apiMode ? estadoSesion : 'autenticada',
        reintentarVerificacion,
        errorSesion: apiMode ? errorSesion : sesion.error,
        login,
        logout,
        registrar,
        actualizarSesion,
      }}
    >
      {children}
    </SesionContext.Provider>
  )
}
