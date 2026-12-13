import { beforeEach, describe, expect, it, vi } from 'vitest'

const httpMock = vi.hoisted(() => ({
  get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(),
}))
const cerrar = vi.hoisted(() => vi.fn())
vi.mock('./http.js', () => ({ http: httpMock, cerrarSesionRemota: cerrar }))

import { boostLevelApi as api } from './boostlevel.api.js'

describe('cliente API de Boost Level', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
      httpMock[method].mockResolvedValue({ data: { id: 'respuesta' } })
    }
  })

  it('cubre operaciones públicas, autenticación y perfil', async () => {
    await api.listarCategorias()
    await api.obtenerCategoria('x y')
    await api.listarProductos()
    await api.listarProductos('cat 1')
    await api.obtenerProducto('a/b')
    await api.login('a@b.cl', 'clave')
    await api.registrar({ run: '1', nombre: 'N', apellidos: 'A', correo: 'a@b.cl', regionId: 'R', comunaId: 'C', claveDemo: 'p', confirmacion: 'p' })
    await api.logout()
    await api.cambiarPassword({})
    await api.comprar({})
    await api.listarMisCompras()
    await api.obtenerMiCompra('id 1')
    await api.obtenerMiPerfil()
    await api.actualizarMiPerfil({ regionId: 'R', comunaId: 'C' })
    expect(httpMock.get).toHaveBeenCalled()
    expect(cerrar).toHaveBeenCalledOnce()
  })

  it('cubre operaciones de administración y carga de imagen', async () => {
    await api.listarProductosAdmin()
    await api.listarCategoriasAdmin()
    await api.listarUsuariosAdmin()
    await api.obtenerUsuarioAdmin('u/1')
    await api.listarVentasAdmin()
    await api.crearProducto({})
    await api.actualizarProducto('p/1', {})
    await api.desactivarProducto('p/1')
    await api.cambiarEstadoProducto('p/1', false)
    await api.subirImagenProducto(new File(['imagen'], 'foto.png', { type: 'image/png' }))
    await api.crearCategoria({})
    await api.actualizarCategoria('c/1', {})
    await api.desactivarCategoria('c/1')
    await api.cambiarEstadoCategoria('c/1', true)
    await api.crearUsuario({})
    await api.actualizarPerfil({ id: 'u1', correo: 'a@b.cl', fechaNacimiento: '2000-01-01', rol: 'cliente' }, {})
    await api.actualizarUsuario('u1', {})
    await api.desactivarUsuario('u1')
    await api.cambiarEstadoUsuario('u1', true)
    expect(httpMock.put).toHaveBeenCalled()
    expect(httpMock.patch).toHaveBeenCalled()
    expect(httpMock.delete).toHaveBeenCalled()
  })
})
