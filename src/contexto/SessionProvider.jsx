import { useContext, useEffect, useRef, useState } from 'react'
import TiendaContext from './TiendaContext.js'

import { crearStorage } from '../repositories/storage.adapter.js'
import { leerSesion, iniciarSesion, cerrarSesion } from '../services/sesion.service.js'
import { boostLevelApi } from '../api/boostlevel.api.js'
import { leerAccessToken, leerUsuario, guardarUsuario, limpiarTokens } from '../api/session.tokens.js'
import { mapearUsuario } from '../api/mappers.js'
import { mensajeApi } from '../api/http.js'

import SesionContext from './SesionContext.js'

export default function SessionProvider({ children, sessionStorage, apiMode = false }) {
  const { repo, estado, cargarDatosApi } = useContext(TiendaContext)
  const [storage] = useState(() => sessionStorage || crearStorage(() => window.sessionStorage))
  const [sesion, setSesion] = useState(() => leerSesion(storage))
  const [usuarioApi, setUsuarioApi] = useState(() => (apiMode && leerAccessToken() ? leerUsuario() : null))
  const cargaInicialRef = useRef(false)
  const usuario = apiMode
    ? usuarioApi
    : estado.usuarios.find((u) => u.id === sesion.usuarioId && u.activo) || null
  useEffect(() => {
    if (!apiMode || cargaInicialRef.current) return
    cargaInicialRef.current = true
    void cargarDatosApi(usuarioApi)
  }, [apiMode, usuarioApi, cargarDatosApi])
  function login(correo, clave) {
    if (apiMode) {
      return (async () => {
        try {
          const respuesta = await boostLevelApi.login(correo, clave)
          let usuario = mapearUsuario(respuesta)
          if (usuario.rol === 'admin') {
            usuario = mapearUsuario(await boostLevelApi.obtenerUsuarioAdmin(usuario.id))
          }
          guardarUsuario(usuario)
          setUsuarioApi(usuario)
          await cargarDatosApi(usuario)
          return { ok: true, data: usuario }
        } catch (error) {
          return { ok: false, error: { codigo: 'ACCESO_DENEGADO', ...mensajeApi(error) } }
        }
      })()
    }
    const result = iniciarSesion(repo, storage, correo, clave)
    if (result.ok) setSesion({ usuarioId: result.data.id, error: null })
    return result
  }
  function logout() {
    if (apiMode) {
      return (async () => {
        try {
          await boostLevelApi.logout()
          return { ok: true }
        } catch (error) {
          return { ok: false, error: { codigo: 'SESION_INVALIDA', ...mensajeApi(error) } }
        } finally {
          limpiarTokens()
          setUsuarioApi(null)
          await cargarDatosApi(null)
        }
      })()
    }
    const result = cerrarSesion(storage)
    if (result.ok) setSesion({ usuarioId: null, error: null })
    return result
  }
  function registrar(datos) {
    if (!apiMode) return { ok: false, error: { codigo: 'NO_DISPONIBLE', mensaje: 'Registro API no está activo.' } }
    return (async () => {
      try {
        const respuesta = await boostLevelApi.registrar(datos)
        const usuario = {
          ...mapearUsuario(respuesta),
          run: datos.run,
          apellidos: datos.apellidos,
          fechaNacimiento: datos.fechaNacimiento,
          regionId: datos.regionId,
          comunaId: datos.comunaId,
          direccion: datos.direccion,
        }
        guardarUsuario(usuario)
        setUsuarioApi(usuario)
        await cargarDatosApi(usuario)
        return { ok: true, data: usuario }
      } catch (error) {
        const detalle = mensajeApi(error)
        return { ok: false, error: { codigo: detalle.status === 409 ? 'DUPLICADO' : 'VALIDACION', ...detalle } }
      }
    })()
  }
  function actualizarSesion(usuario) {
    if (!apiMode) return
    guardarUsuario(usuario)
    setUsuarioApi(usuario)
  }
  return (
    <SesionContext.Provider
      value={{ usuario, login, logout, registrar, actualizarSesion, errorSesion: apiMode ? null : sesion.error }}
    >
      {children}
    </SesionContext.Provider>
  )
}
