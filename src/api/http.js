import axios from 'axios'
import {
  guardarTokens,
  guardarUsuario,
  leerAccessToken,
  leerRefreshToken,
  limpiarTokens,
} from './session.tokens.js'

const baseURL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1').replace(/\/$/, '')

export const http = axios.create({
  baseURL,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  timeout: 15000,
})

let refreshEnCurso = null
let revisionSesion = 0
let cierreSesionSolicitado = false

export function invalidarRespuestasSesion() {
  revisionSesion += 1
}

async function cerrarSesionRemota() {
  cierreSesionSolicitado = true
  try {
    if (refreshEnCurso) {
      try { await refreshEnCurso } catch { /* Se intentará revocar con el access token vigente. */ }
    }
    let accessToken = leerAccessToken()
    let refreshToken = leerRefreshToken()
    if (accessToken) {
      try {
        await axios.post(`${baseURL}/auth/logout`, {}, {
          timeout: 15000,
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        return
      } catch (error) {
        if (error?.response?.status !== 401 || !refreshToken) throw error
      }
    }
    if (!refreshToken) return
    const { data } = await axios.post(`${baseURL}/auth/refresh`, { refreshToken }, { timeout: 15000 })
    guardarTokens(data)
    accessToken = data.accessToken
    await axios.post(`${baseURL}/auth/logout`, {}, {
      timeout: 15000,
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  } finally {
    limpiarTokens()
    revisionSesion += 1
    cierreSesionSolicitado = false
  }
}

http.interceptors.request.use((config) => {
  config._revisionSesion = revisionSesion
  const token = leerAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config
    const esRefresh = config?.url?.endsWith('/auth/refresh')
    if (error.response?.status !== 401 || !config || config._reintentoAuth || esRefresh
      || cierreSesionSolicitado || config._revisionSesion !== revisionSesion) {
      throw error
    }

    const refreshToken = leerRefreshToken()
    if (!refreshToken) {
      limpiarTokens()
      throw error
    }

    config._reintentoAuth = true
    const revisionAlIniciar = revisionSesion
    try {
      refreshEnCurso ||= axios
        .post(`${baseURL}/auth/refresh`, { refreshToken }, { timeout: 15000 })
        .then(({ data }) => {
          const renovacionDuranteCierre = cierreSesionSolicitado
            && leerRefreshToken() === refreshToken
          if ((revisionSesion !== revisionAlIniciar && !renovacionDuranteCierre)
            || leerRefreshToken() !== refreshToken) {
            throw new Error('La sesión cambió durante la renovación.')
          }
          guardarTokens(data)
          if (data.id && data.rol) {
            guardarUsuario({
              id: data.id,
              correo: data.correo,
              nombre: data.nombre,
              rol: String(data.rol).toLowerCase(),
              activo: true,
            })
          }
          revisionSesion += 1
          return { accessToken: data.accessToken, revision: revisionSesion }
        })
        .finally(() => {
          refreshEnCurso = null
        })
      const renovacion = await refreshEnCurso
      config._revisionSesion = renovacion.revision
      config.headers.Authorization = `Bearer ${renovacion.accessToken}`
      return http(config)
    } catch (refreshError) {
      if (revisionSesion === revisionAlIniciar && leerRefreshToken() === refreshToken) {
        limpiarTokens()
        revisionSesion += 1
      }
      throw refreshError
    }
  },
)

export function mensajeApi(error) {
  const body = error?.response?.data
  return {
    status: error?.response?.status || 0,
    mensaje: body?.message || error?.message || 'No fue posible conectar con el servidor.',
    campos: body?.campos || {},
    codigo: body?.status || error?.code || 'ERROR_RED',
  }
}

export { cerrarSesionRemota }
