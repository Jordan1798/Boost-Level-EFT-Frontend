import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { useContext } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TiendaProvider from './TiendaProvider.jsx'
import TiendaContext from './TiendaContext.js'
import SessionProvider from './SessionProvider.jsx'
import SesionContext from './SesionContext.js'

const api = vi.hoisted(() => ({
  listarCategorias: vi.fn(),
  listarProductos: vi.fn(),
  listarProductosAdmin: vi.fn(),
  listarVentasAdmin: vi.fn(),
  listarCategoriasAdmin: vi.fn(),
  listarUsuariosAdmin: vi.fn(),
  listarMisCompras: vi.fn(),
  obtenerMiPerfil: vi.fn(),
}))

vi.mock('../api/boostlevel.api.js', () => ({ boostLevelApi: api }))

function diferida() {
  let resolver
  const promesa = new Promise((resolve) => { resolver = resolve })
  return { promesa, resolver }
}

function EstadoTienda() {
  const { apiEstado, cargarDatosApi } = useContext(TiendaContext)
  return <>
    <p data-testid="estado-api">{apiEstado.cargando ? 'cargando' : apiEstado.error ? 'error' : 'listo'}</p>
    <p data-testid="cantidad-compras">{apiEstado.pedidos.length}</p>
    <button onClick={() => void cargarDatosApi()}>Carga pública</button>
    <button onClick={() => void cargarDatosApi({ rol: 'cliente' })}>Carga CLIENTE</button>
  </>
}

function EstadoSesionTienda() {
  const { apiEstado } = useContext(TiendaContext)
  const { usuario } = useContext(SesionContext)
  return <>
    <p data-testid="usuario-sesion">{usuario?.id || 'sin sesión'}</p>
    <p data-testid="estado-historial">{apiEstado.cargando ? 'cargando' : apiEstado.error ? 'error' : 'listo'}</p>
    <p data-testid="compras-restauradas">{apiEstado.pedidos.length}</p>
  </>
}

describe('TiendaProvider: restauración de compras del cliente', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.sessionStorage.clear()
  })

  it('no permite que una carga pública tardía borre el historial cargado para el CLIENTE', async () => {
    const categoriasPublicas = diferida()
    const productosPublicos = diferida()
    api.listarCategorias
      .mockReturnValueOnce(categoriasPublicas.promesa)
      .mockResolvedValueOnce([])
    api.listarProductos
      .mockReturnValueOnce(productosPublicos.promesa)
      .mockResolvedValueOnce([])
    api.listarMisCompras.mockResolvedValueOnce([{
      id: 'boleta-1', estado: 'CONFIRMADO', creadoEn: '2026-11-24T12:00:00Z',
      clienteCorreo: 'cliente@duoc.cl', detalles: [],
    }])

    render(<TiendaProvider apiMode><EstadoTienda /></TiendaProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Carga pública' }))
    await waitFor(() => expect(api.listarCategorias).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Carga CLIENTE' }))
    await waitFor(() => expect(screen.getByTestId('cantidad-compras')).toHaveTextContent('1'))
    expect(api.listarMisCompras).toHaveBeenCalledTimes(1)

    await act(async () => {
      categoriasPublicas.resolver([])
      productosPublicos.resolver([])
      await Promise.all([categoriasPublicas.promesa, productosPublicos.promesa])
    })

    expect(screen.getByTestId('estado-api')).toHaveTextContent('listo')
    expect(screen.getByTestId('cantidad-compras')).toHaveTextContent('1')
  })

  it('restaura el historial del CLIENTE después de F5 incluso bajo StrictMode', async () => {
    window.sessionStorage.setItem('boostLevel:auth:accessToken:v1', 'token-de-prueba')
    window.sessionStorage.setItem('boostLevel:auth:refreshToken:v1', 'refresh-de-prueba')
    window.sessionStorage.setItem('boostLevel:auth:user:v1', JSON.stringify({
      id: 'cliente-1', correo: 'cliente@duoc.cl', nombre: 'Cliente', rol: 'cliente', activo: true,
    }))
    api.listarCategorias.mockResolvedValue([])
    api.listarProductos.mockResolvedValue([])
    api.listarMisCompras.mockResolvedValue([
      { id: 'boleta-1', estado: 'CONFIRMADO', clienteCorreo: 'cliente@duoc.cl', detalles: [] },
      { id: 'boleta-2', estado: 'CONFIRMADO', clienteCorreo: 'cliente@duoc.cl', detalles: [] },
    ])
    api.obtenerMiPerfil.mockResolvedValue({
      id: 'cliente-1', correo: 'cliente@duoc.cl', nombre: 'Cliente', rol: 'CLIENTE', activo: true,
    })

    render(<StrictMode>
      <TiendaProvider apiMode>
        <SessionProvider apiMode><EstadoSesionTienda /></SessionProvider>
      </TiendaProvider>
    </StrictMode>)

    await waitFor(() => expect(screen.getByTestId('compras-restauradas')).toHaveTextContent('2'))
    expect(screen.getByTestId('usuario-sesion')).toHaveTextContent('cliente-1')
    expect(screen.getByTestId('estado-historial')).toHaveTextContent('listo')
    expect(api.listarMisCompras).toHaveBeenCalledTimes(1)
  })

  it('no confía en el perfil en caché y verifica el rol antes de restaurar el historial', async () => {
    const perfilPendiente = diferida()
    window.sessionStorage.setItem('boostLevel:auth:accessToken:v1', 'token-de-prueba')
    window.sessionStorage.setItem('boostLevel:auth:refreshToken:v1', 'refresh-de-prueba')
    window.sessionStorage.setItem('boostLevel:auth:user:v1', JSON.stringify({
      id: 'atacante', correo: 'admin@ejemplo.cl', nombre: 'Caché', rol: 'admin', activo: true,
    }))
    api.listarCategorias.mockResolvedValue([])
    api.listarProductos.mockResolvedValue([])
    api.obtenerMiPerfil.mockReturnValue(perfilPendiente.promesa)
    api.listarMisCompras.mockResolvedValue([])

    render(<TiendaProvider apiMode><SessionProvider apiMode><EstadoSesionTienda /></SessionProvider></TiendaProvider>)

    expect(screen.getByTestId('usuario-sesion')).toHaveTextContent('sin sesión')
    expect(api.listarUsuariosAdmin).not.toHaveBeenCalled()
    await act(async () => {
      perfilPendiente.resolver({
        id: 'cliente-real', correo: 'cliente@duoc.cl', nombre: 'Cliente', rol: 'CLIENTE', activo: true,
      })
      await perfilPendiente.promesa
    })
    await waitFor(() => expect(screen.getByTestId('usuario-sesion')).toHaveTextContent('cliente-real'))
    expect(api.listarUsuariosAdmin).not.toHaveBeenCalled()
  })
})
