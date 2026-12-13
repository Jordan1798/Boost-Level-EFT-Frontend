import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import TiendaProvider from './TiendaProvider.jsx'
import SessionProvider from './SessionProvider.jsx'
import SesionContext from './SesionContext.js'

const api = vi.hoisted(() => ({
  listarCategorias: vi.fn(), listarProductos: vi.fn(), obtenerMiPerfil: vi.fn(),
  listarProductosAdmin: vi.fn(), listarVentasAdmin: vi.fn(), listarCategoriasAdmin: vi.fn(),
  listarUsuariosAdmin: vi.fn(), listarMisCompras: vi.fn(), logout: vi.fn(),
}))
vi.mock('../api/boostlevel.api.js', () => ({ boostLevelApi: api }))

function diferida() {
  let resolver
  let rechazar
  const promesa = new Promise((resolve, reject) => { resolver = resolve; rechazar = reject })
  return { promesa, resolver, rechazar }
}

function RutaPrivada() {
  const location = useLocation()
  return <p>Privado: {location.pathname}</p>
}

function ControlesSesion() {
  const { login, logout, estadoSesion, errorSesion } = React.useContext(SesionContext)
  return <>
    <p data-testid="estado-sesion">{estadoSesion}</p>
    <p data-testid="error-sesion">{errorSesion?.mensaje || ''}</p>
    <button onClick={() => void login('admin@ejemplo.cl', 'clave')}>Entrar</button>
    <button onClick={() => void logout()}>Salir</button>
  </>
}

function AplicacionPrueba() {
  return <TiendaProvider apiMode><SessionProvider apiMode>
    <ControlesSesion />
    <Routes>
      <Route element={<RutaAdmin />}>
        <Route path="/admin/usuarios" element={<RutaPrivada />} />
      </Route>
      <Route path="/login" element={<p>Login</p>} />
    </Routes>
  </SessionProvider></TiendaProvider>
}

import React from 'react'
import RutaAdmin from '../componentes/navegacion/RutaAdmin.jsx'

describe('SessionProvider: autenticación API y protección de rutas', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.sessionStorage.clear()
    api.listarCategorias.mockResolvedValue([])
    api.listarProductos.mockResolvedValue([])
    api.listarProductosAdmin.mockResolvedValue([])
    api.listarVentasAdmin.mockResolvedValue([])
    api.listarCategoriasAdmin.mockResolvedValue([])
    api.listarUsuariosAdmin.mockResolvedValue([])
    api.listarMisCompras.mockResolvedValue([])
    api.logout.mockResolvedValue()
  })

  it('bloquea contenido privado hasta validar el perfil y descarta el rol ADMIN en caché', async () => {
    const perfil = diferida()
    window.sessionStorage.setItem('boostLevel:auth:accessToken:v1', 'access')
    window.sessionStorage.setItem('boostLevel:auth:refreshToken:v1', 'refresh')
    window.sessionStorage.setItem('boostLevel:auth:user:v1', JSON.stringify({
      id: 'falso', correo: 'falso@ejemplo.cl', rol: 'admin', activo: true,
    }))
    api.obtenerMiPerfil.mockReturnValue(perfil.promesa)

    render(<MemoryRouter initialEntries={['/admin/usuarios']}><AplicacionPrueba /></MemoryRouter>)

    expect(screen.getByRole('status')).toHaveTextContent('Verificando sesión')
    expect(screen.queryByText('Privado: /admin/usuarios')).not.toBeInTheDocument()
    expect(api.listarUsuariosAdmin).not.toHaveBeenCalled()
    await act(async () => {
      perfil.resolver({ id: 'real', correo: 'cliente@ejemplo.cl', rol: 'CLIENTE', activo: true })
      await perfil.promesa
    })
    expect(await screen.findByText('Login')).toBeInTheDocument()
    expect(screen.queryByText('Privado: /admin/usuarios')).not.toBeInTheDocument()
    expect(api.listarUsuariosAdmin).not.toHaveBeenCalled()
  })

  it('no usa perfil almacenado si faltan tokens', async () => {
    window.sessionStorage.setItem('boostLevel:auth:user:v1', JSON.stringify({
      id: 'falso', rol: 'admin', activo: true,
    }))
    render(<MemoryRouter initialEntries={['/admin/usuarios']}><AplicacionPrueba /></MemoryRouter>)
    expect(await screen.findByText('Login')).toBeInTheDocument()
    expect(api.obtenerMiPerfil).not.toHaveBeenCalled()
    expect(api.listarUsuariosAdmin).not.toHaveBeenCalled()
  })

  it('muestra el rechazo del login en el formulario sin marcar un error global de conexión', async () => {
    api.login = vi.fn().mockRejectedValue({ response: { status: 401, data: { message: 'Correo o contraseña incorrectos.' } } })
    render(<MemoryRouter initialEntries={['/login']}><AplicacionPrueba /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(api.login).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByTestId('estado-sesion')).toHaveTextContent('anonima'))
    expect(screen.getByTestId('error-sesion')).toBeEmptyDOMElement()
    expect(window.sessionStorage.getItem('boostLevel:auth:accessToken:v1')).toBeNull()
  })

  it('mantiene bloqueada la ruta en error de red y permite reintentar la verificación', async () => {
    window.sessionStorage.setItem('boostLevel:auth:accessToken:v1', 'access')
    window.sessionStorage.setItem('boostLevel:auth:refreshToken:v1', 'refresh')
    api.obtenerMiPerfil.mockRejectedValueOnce(new Error('sin conexión')).mockResolvedValueOnce({
      id: 'admin-real', correo: 'admin@ejemplo.cl', rol: 'ADMIN', activo: true,
    })
    render(<MemoryRouter initialEntries={['/admin/usuarios']}><AplicacionPrueba /></MemoryRouter>)

    expect(await screen.findByRole('alert')).toHaveTextContent('sin conexión')
    expect(screen.queryByText('Privado: /admin/usuarios')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Privado: /admin/usuarios')).toBeInTheDocument()
    expect(api.obtenerMiPerfil).toHaveBeenCalledTimes(2)
  })

  it('no restaura la sesión si una respuesta de perfil llega después de iniciar logout', async () => {
    const perfil = diferida()
    const cierre = diferida()
    window.sessionStorage.setItem('boostLevel:auth:accessToken:v1', 'access')
    window.sessionStorage.setItem('boostLevel:auth:refreshToken:v1', 'refresh')
    api.obtenerMiPerfil.mockReturnValue(perfil.promesa)
    api.logout.mockReturnValue(cierre.promesa)
    render(<MemoryRouter initialEntries={['/admin/usuarios']}><AplicacionPrueba /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))
    expect(screen.getByTestId('estado-sesion')).toHaveTextContent('cerrando')
    await act(async () => {
      perfil.resolver({ id: 'admin-real', correo: 'admin@ejemplo.cl', rol: 'ADMIN', activo: true })
      await perfil.promesa
    })
    expect(screen.queryByText('Privado: /admin/usuarios')).not.toBeInTheDocument()
    await act(async () => { cierre.resolver(); await cierre.promesa })
    await waitFor(() => expect(screen.getByTestId('estado-sesion')).toHaveTextContent('anonima'))
    expect(screen.queryByText('Privado: /admin/usuarios')).not.toBeInTheDocument()
  })

  it('ignora el login tardío si el usuario inició logout mientras esperaba la respuesta', async () => {
    const respuestaLogin = diferida()
    const cierre = diferida()
    api.login = vi.fn(() => respuestaLogin.promesa)
    api.logout.mockReturnValue(cierre.promesa)
    render(<MemoryRouter initialEntries={['/admin/usuarios']}><AplicacionPrueba /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))
    await act(async () => {
      respuestaLogin.resolver({ accessToken: 'access-tardio', refreshToken: 'refresh-tardio' })
      await respuestaLogin.promesa
    })
    expect(window.sessionStorage.getItem('boostLevel:auth:accessToken:v1')).toBeNull()
    await act(async () => { cierre.resolver(); await cierre.promesa })
    await waitFor(() => expect(screen.getByTestId('estado-sesion')).toHaveTextContent('anonima'))
    expect(window.sessionStorage.getItem('boostLevel:auth:refreshToken:v1')).toBeNull()
    expect(screen.queryByText('Privado: /admin/usuarios')).not.toBeInTheDocument()
  })
})
