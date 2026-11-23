const ACCESS_TOKEN_KEY = 'boostLevel:auth:accessToken:v1'
const REFRESH_TOKEN_KEY = 'boostLevel:auth:refreshToken:v1'
const USER_KEY = 'boostLevel:auth:user:v1'

function storage() {
  return typeof window === 'undefined' ? null : window.sessionStorage
}

export function leerAccessToken() {
  return storage()?.getItem(ACCESS_TOKEN_KEY) || null
}

export function leerRefreshToken() {
  return storage()?.getItem(REFRESH_TOKEN_KEY) || null
}

export function guardarTokens({ accessToken, refreshToken }) {
  const target = storage()
  if (!target || !accessToken || !refreshToken) return
  target.setItem(ACCESS_TOKEN_KEY, accessToken)
  target.setItem(REFRESH_TOKEN_KEY, refreshToken)
}

export function guardarUsuario(usuario) {
  const target = storage()
  if (!target || !usuario) return
  const previo = leerUsuario() || {}
  const combinado = { ...previo, ...usuario }
  const minimo = (({ id, correo, nombre, rol, activo }) => ({ id, correo, nombre, rol, activo }))(combinado)
  target.setItem(USER_KEY, JSON.stringify(minimo))
}

export function leerUsuario() {
  try {
    const raw = storage()?.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    limpiarTokens()
    return null
  }
}

export function limpiarTokens() {
  const target = storage()
  target?.removeItem(ACCESS_TOKEN_KEY)
  target?.removeItem(REFRESH_TOKEN_KEY)
  target?.removeItem(USER_KEY)
}
