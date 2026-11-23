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

http.interceptors.request.use((config) => {
  const token = leerAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config
    const esRefresh = config?.url?.endsWith('/auth/refresh')
    if (error.response?.status !== 401 || !config || config._reintentoAuth || esRefresh) {
      throw error
    }

    const refreshToken = leerRefreshToken()
    if (!refreshToken) {
      limpiarTokens()
      throw error
    }

    config._reintentoAuth = true
    try {
      refreshEnCurso ||= axios
        .post(`${baseURL}/auth/refresh`, { refreshToken }, { timeout: 15000 })
        .then(({ data }) => {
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
          return data.accessToken
        })
        .finally(() => {
          refreshEnCurso = null
        })
      const accessToken = await refreshEnCurso
      config.headers.Authorization = `Bearer ${accessToken}`
      return http(config)
    } catch (refreshError) {
      limpiarTokens()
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
