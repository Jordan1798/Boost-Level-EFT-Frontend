import { describe, expect, it } from 'vitest'
import { crearServicios } from './tienda.service.js'
import { preparar, solicitud, usuarioValido } from '../test/factories.js'

function prepararCompra() {
  const { repo, storage } = preparar({
    editar: (estado) => {
      estado.carrito = [{ productoId: 'JM001', cantidad: 2 }]
    },
  })
  const servicios = crearServicios(repo, {
    id: () => 'pedido-prueba',
    ahora: () => new Date('2026-10-26T15:00:00Z'),
  })
  return { repo, storage, servicios }
}

describe('Compra simulada', () => {
  it('cubre operaciones administrativas y ediciones del repositorio local', () => {
    const { repo } = preparar()
    const servicios = crearServicios(repo, { usuarioId: () => 'admin-demo', id: () => 'nuevo-id' })
    const estado = repo.leerEstado()
    const producto = estado.productos[0]
    const categoria = estado.categorias[0]
    const usuario = estado.usuarios.find((item) => item.id === 'cliente-demo')

    expect(servicios.guardarProducto({ ...producto, nombre: 'Producto editado' }, producto.id).ok).toBe(true)
    expect(servicios.desactivarProducto(producto.id).ok).toBe(true)
    expect(servicios.cambiarEstadoProducto(producto.id, true).ok).toBe(true)
    expect(servicios.guardarCategoria('Categoría editada', categoria.id).ok).toBe(true)
    expect(servicios.guardarCategoria('Categoría nueva').ok).toBe(true)
    expect(servicios.guardarUsuario({ ...usuarioValido, correo: 'nuevo@duoc.cl' }).ok).toBe(true)
    expect(servicios.guardarUsuario({ ...usuarioValido, run: '222222222', correo: 'editado@duoc.cl', nombre: 'Editado' }, usuario.id).ok).toBe(true)
    expect(servicios.desactivarUsuario(usuario.id).ok).toBe(true)
    expect(servicios.cambiarEstadoUsuario(usuario.id, true).ok).toBe(true)
    expect(servicios.guardarPerfil({ nombre: 'Admin', apellidos: 'Actualizado', direccion: 'Calle 1', regionId: 'Metropolitana de Santiago', comunaId: 'Santiago' }).ok).toBe(true)
    expect(servicios.guardarDatosPropios({ nombre: 'Admin', apellidos: 'Propio', regionId: 'RM', comunaId: 'Santiago', direccion: 'Calle 2' }).ok).toBe(true)
    expect(servicios.obtenerPerfilPropio().ok).toBe(true)
    expect(servicios.obtenerBoletaPropia('no-existe').ok).toBe(false)
    expect(servicios.carrito({ tipo: 'AGREGAR', productoId: producto.id, cantidad: 1 }).ok).toBe(true)
  })

  it('confirma el pedido y no descuenta stock al repetir el mismo intento', async () => {
    const { repo, servicios } = prepararCompra()
    const datos = solicitud(repo.leerEstado())

    const primera = await servicios.confirmarCompra(datos)
    const repetida = await servicios.confirmarCompra(datos)

    expect(primera.ok).toBe(true)
    expect(repetida.data.id).toBe(primera.data.id)
    expect(repo.leerEstado().pedidos).toHaveLength(1)
    expect(repo.leerEstado().pedidos[0].total).toBe(59980)
    expect(repo.leerEstado().productos[0].stock).toBe(13)
    expect(repo.leerEstado().carrito).toEqual([])
  })

  it('conserva el estado cuando se rechaza el pago', async () => {
    const { repo, servicios } = prepararCompra()
    const antes = repo.leerEstado()
    const datos = solicitud(antes, null, { resultadoSimulado: 'rechazado' })

    const resultado = await servicios.confirmarCompra(datos)

    expect(resultado.error.codigo).toBe('PAGO_RECHAZADO')
    expect(repo.leerEstado()).toEqual(antes)
  })

  it('conserva el estado cuando falla el guardado', async () => {
    const { repo, storage, servicios } = prepararCompra()
    const antes = repo.leerEstado()
    const datos = solicitud(antes)
    storage.guardar = () => {
      throw new Error('Almacenamiento sin espacio')
    }

    const resultado = await servicios.confirmarCompra(datos)

    expect(resultado.error.codigo).toBe('PERSISTENCIA')
    expect(repo.leerEstado()).toEqual(antes)
  })

  it('impide administrar categorías sin una sesión de administrador', () => {
    const { repo } = preparar()
    const antes = repo.leerEstado()
    const servicios = crearServicios(repo, { usuarioId: () => null })

    const resultado = servicios.guardarCategoria('Categoría de prueba')

    expect(resultado.error.codigo).toBe('ACCESO_DENEGADO')
    expect(repo.leerEstado()).toEqual(antes)
  })
})
