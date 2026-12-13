import { carritoReducer } from '../domain/carrito.reducer.js'
import { boostLevelApi } from '../api/boostlevel.api.js'
import { mapearVenta } from '../api/mappers.js'
import { mensajeApi } from '../api/http.js'
import { mapearUsuario } from '../api/mappers.js'

const resultadoError = (error) => {
  const apiError = mensajeApi(error)
  const codigo = apiError.status === 402 ? 'PAGO_RECHAZADO'
    : apiError.status === 409 ? 'CONFLICTO'
      : apiError.status === 401 ? 'ACCESO_DENEGADO'
        : apiError.status === 403 ? 'PERMISOS_INSUFICIENTES' : 'ERROR_API'
  return { ok: false, error: { ...apiError, codigo } }
}

export function crearServiciosApi(repo, {
  usuario = null,
  cargarDatosApi = async () => {},
  actualizarPrivado = () => {},
  actualizarSesion = () => {},
} = {}) {
  async function ejecutar(operacion) {
    try {
      const data = await operacion()
      await cargarDatosApi(usuario)
      return { ok: true, data }
    } catch (error) {
      return resultadoError(error)
    }
  }
  return {
    carrito(accion) {
      try {
        const estado = repo.actualizar((anterior) => ({
          ...anterior,
          carrito: carritoReducer(anterior.carrito, {
            ...accion,
            producto: anterior.productos.find((producto) => producto.id === accion.productoId),
          }),
        }))
        return { ok: true, data: estado }
      } catch (error) {
        return { ok: false, error: { codigo: error.codigo || 'ERROR_CARRITO', mensaje: error.message, campos: {} } }
      }
    },
    async confirmarCompra(solicitud) {
      try {
        const venta = mapearVenta(await boostLevelApi.comprar(solicitud))
        repo.actualizar((estado) => ({ ...estado, carrito: [] }))
        await cargarDatosApi(usuario)
        return { ok: true, data: venta }
      } catch (error) {
        return resultadoError(error)
      }
    },
    guardarProducto(datos, id = null) {
      return ejecutar(() => id ? boostLevelApi.actualizarProducto(id, datos) : boostLevelApi.crearProducto(datos))
    },
    desactivarProducto(id) {
      return ejecutar(() => boostLevelApi.desactivarProducto(id))
    },
    cambiarEstadoProducto(id, activo) {
      return ejecutar(async () => {
        const data = await boostLevelApi.cambiarEstadoProducto(id, activo)
        const actualizado = { ...data, categoriaId: data.categoriaId }
        repo.actualizar((estado) => ({
          ...estado,
          productos: estado.productos.map((item) => item.id === id ? { ...item, ...actualizado } : item),
        }))
        return actualizado
      })
    },
    subirImagenProducto(archivo) {
      try {
        return boostLevelApi.subirImagenProducto(archivo).then((data) => ({ ok: true, data }))
          .catch(resultadoError)
      } catch (error) { return Promise.resolve(resultadoError(error)) }
    },
    guardarCategoria(nombre, id = null) {
      const body = { nombre: nombre.trim() }
      return ejecutar(() => id ? boostLevelApi.actualizarCategoria(id, body) : boostLevelApi.crearCategoria(body))
    },
    desactivarCategoria(id) {
      return ejecutar(() => boostLevelApi.desactivarCategoria(id))
    },
    cambiarEstadoCategoria(id, activo) {
      return ejecutar(async () => {
        const data = await boostLevelApi.cambiarEstadoCategoria(id, activo)
        repo.actualizar((estado) => ({
          ...estado,
          categorias: estado.categorias.map((item) => item.id === id ? { ...item, ...data } : item),
        }))
        return data
      })
    },
    guardarUsuario(datos, id = null) {
      const payload = {
        run: datos.run,
        nombre: datos.nombre,
        apellidos: datos.apellidos,
        correo: datos.correo,
        fechaNacimiento: datos.fechaNacimiento,
        region: datos.region ?? datos.regionId,
        comuna: datos.comuna ?? datos.comunaId,
        direccion: datos.direccion,
        rol: String(datos.rol || 'cliente').toUpperCase(),
      }
      if (!id) payload.password = datos.password ?? datos.claveDemo
      else delete payload.run
      return ejecutar(async () => {
        const respuesta = id
          ? await boostLevelApi.actualizarUsuario(id, payload)
          : await boostLevelApi.crearUsuario(payload)
        const actualizado = mapearUsuario(respuesta)
        if (actualizado.id === usuario?.id) actualizarSesion(actualizado)
        return actualizado
      })
    },
    desactivarUsuario(id) {
      return ejecutar(() => boostLevelApi.desactivarUsuario(id))
    },
    cambiarEstadoUsuario(id, activo) {
      return ejecutar(async () => {
        const actualizado = mapearUsuario(await boostLevelApi.cambiarEstadoUsuario(id, activo))
        actualizarPrivado((estado) => ({
          usuarios: estado.usuarios.map((item) => item.id === id ? actualizado : item),
        }))
        return actualizado
      })
    },
    guardarPerfil(datos) {
      return ejecutar(async () => {
        const respuesta = await boostLevelApi.actualizarPerfil(usuario, datos)
        const actualizado = mapearUsuario(respuesta)
        actualizarSesion(actualizado)
        actualizarPrivado({ usuarios: (await boostLevelApi.listarUsuariosAdmin()).map(mapearUsuario) })
        return actualizado
      })
    },
    async obtenerPerfilPropio() {
      try {
        const data = mapearUsuario(await boostLevelApi.obtenerMiPerfil())
        return { ok: true, data }
      } catch (error) { return resultadoError(error) }
    },
    async guardarDatosPropios(datos) {
      try {
        const actualizado = mapearUsuario(await boostLevelApi.actualizarMiPerfil(datos))
        actualizarSesion(actualizado)
        return { ok: true, data: actualizado }
      } catch (error) { return resultadoError(error) }
    },
    async obtenerBoletaPropia(id) {
      try { return { ok: true, data: mapearVenta(await boostLevelApi.obtenerMiCompra(id)) } }
      catch (error) { return resultadoError(error) }
    },
  }

}
