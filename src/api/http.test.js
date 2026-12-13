import axios from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { http, invalidarRespuestasSesion } from './http.js'
import { guardarTokens, leerAccessToken, leerRefreshToken, limpiarTokens } from './session.tokens.js'

function diferida() {
  let resolver
  const promesa = new Promise((resolve) => { resolver = resolve })
  return { promesa, resolver }
}

describe('interceptor de sesión HTTP', () => {
  const adaptadorAnteriorHttp = http.defaults.adapter
  const adaptadorAnteriorAxios = axios.defaults.adapter

  afterEach(() => {
    http.defaults.adapter = adaptadorAnteriorHttp
    axios.defaults.adapter = adaptadorAnteriorAxios
    limpiarTokens()
    vi.restoreAllMocks()
  })

  it('no borra los tokens de una sesión nueva si la renovación anterior termina tarde', async () => {
    const renovacion = diferida()
    const refreshIniciado = vi.fn()
    const adaptador = (config) => {
      if (config.url.endsWith('/auth/refresh')) {
        refreshIniciado()
        return renovacion.promesa.then((data) => ({
          data, status: 200, statusText: 'OK', headers: {}, config, request: {},
        }))
      }
      if (config.url.endsWith('/protected')) {
        return Promise.reject({
          config,
          response: { status: 401, data: { message: 'token expirado' }, config },
        })
      }
      throw new Error('Solicitud inesperada en la prueba.')
    }
    http.defaults.adapter = adaptador
    axios.defaults.adapter = adaptador
    guardarTokens({ accessToken: 'access-antiguo', refreshToken: 'refresh-antiguo' })

    const solicitud = http.get('/protected')
    await vi.waitFor(() => expect(refreshIniciado).toHaveBeenCalledOnce())
    invalidarRespuestasSesion()
    guardarTokens({ accessToken: 'access-nuevo', refreshToken: 'refresh-nuevo' })
    renovacion.resolver({ accessToken: 'access-renovado-antiguo', refreshToken: 'refresh-rotado-antiguo' })

    await expect(solicitud).rejects.toThrow('La sesión cambió durante la renovación.')
    expect(leerAccessToken()).toBe('access-nuevo')
    expect(leerRefreshToken()).toBe('refresh-nuevo')
  })
})
