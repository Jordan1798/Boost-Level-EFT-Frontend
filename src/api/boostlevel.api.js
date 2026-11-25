import { http } from './http.js'
import { guardarTokens, guardarUsuario, limpiarTokens } from './session.tokens.js'
import { mapearUsuario } from './mappers.js'

export const boostLevelApi = {
  async listarCategorias() {
    return (await http.get('/categorias')).data
  },
  async obtenerCategoria(id) {
    return (await http.get(`/categorias/${encodeURIComponent(id)}`)).data
  },
  async listarProductos(categoriaId) {
    return (await http.get('/productos', { params: categoriaId ? { categoriaId } : {} })).data
  },
  async obtenerProducto(id) {
    return (await http.get(`/productos/${encodeURIComponent(id)}`)).data
  },
  async login(correo, password) {
    const { data } = await http.post('/auth/login', { correo, password })
    guardarTokens(data)
    guardarUsuario(mapearUsuario(data))
    return data
  },
  async registrar(datos) {
    const payload = {
      run: datos.run,
      nombre: datos.nombre,
      apellidos: datos.apellidos,
      correo: datos.correo,
      fechaNacimiento: datos.fechaNacimiento,
      region: datos.region ?? datos.regionId,
      comuna: datos.comuna ?? datos.comunaId,
      direccion: datos.direccion,
      password: datos.password ?? datos.claveDemo,
      confirmarPassword: datos.confirmarPassword ?? datos.confirmacion,
    }
    const { data } = await http.post('/auth/registro', payload)
    guardarTokens(data)
    guardarUsuario(mapearUsuario(data))
    return data
  },
  async logout() {
    try {
      await http.post('/auth/logout')
    } finally {
      limpiarTokens()
    }
  },
  async cambiarPassword(datos) {
    return http.patch('/auth/password', datos)
  },
  async comprar(datos) {
    return (await http.post('/compras', datos)).data
  },
  async listarMisCompras() {
    return (await http.get('/compras/mias')).data
  },
  async obtenerMiCompra(id) {
    return (await http.get(`/compras/mias/${encodeURIComponent(id)}`)).data
  },
  async obtenerMiPerfil() {
    return (await http.get('/auth/perfil')).data
  },
  async actualizarMiPerfil(datos) {
    return (await http.put('/auth/perfil', {
      nombre: datos.nombre,
      apellidos: datos.apellidos,
      region: datos.region ?? datos.regionId,
      comuna: datos.comuna ?? datos.comunaId,
      direccion: datos.direccion,
    })).data
  },
  async listarProductosAdmin() {
    return (await http.get('/admin/productos')).data
  },
  async listarCategoriasAdmin() {
    return (await http.get('/admin/categorias')).data
  },
  async listarUsuariosAdmin() {
    return (await http.get('/admin/usuarios')).data
  },
  async obtenerUsuarioAdmin(id) {
    return (await http.get(`/admin/usuarios/${encodeURIComponent(id)}`)).data
  },
  async listarVentasAdmin() {
    return (await http.get('/admin/ventas')).data
  },
  async crearProducto(datos) {
    return (await http.post('/productos', datos)).data
  },
  async actualizarProducto(id, datos) {
    return (await http.put(`/productos/${encodeURIComponent(id)}`, datos)).data
  },
  async desactivarProducto(id) {
    return http.delete(`/productos/${encodeURIComponent(id)}`)
  },
  async cambiarEstadoProducto(id, activo) {
    return (await http.patch(`/productos/${encodeURIComponent(id)}/estado`, { activo })).data
  },
  async subirImagenProducto(archivo) {
    const formulario = new FormData()
    formulario.append('archivo', archivo)
    return (await http.post('/productos/imagenes', formulario, { headers: { 'Content-Type': 'multipart/form-data' } })).data
  },
  async crearCategoria(datos) {
    return (await http.post('/categorias', datos)).data
  },
  async actualizarCategoria(id, datos) {
    return (await http.put(`/categorias/${encodeURIComponent(id)}`, datos)).data
  },
  async desactivarCategoria(id) {
    return http.delete(`/categorias/${encodeURIComponent(id)}`)
  },
  async cambiarEstadoCategoria(id, activo) {
    return (await http.patch(`/categorias/${encodeURIComponent(id)}/estado`, { activo })).data
  },
  async crearUsuario(datos) {
    return (await http.post('/admin/usuarios', datos)).data
  },
  async actualizarPerfil(usuario, datos) {
    return (await http.put(`/admin/usuarios/${encodeURIComponent(usuario.id)}`, {
      nombre: datos.nombre,
      apellidos: datos.apellidos,
      correo: usuario.correo,
      fechaNacimiento: usuario.fechaNacimiento,
      region: datos.region ?? datos.regionId,
      comuna: datos.comuna ?? datos.comunaId,
      direccion: datos.direccion,
      rol: usuario.rol.toUpperCase(),
    })).data
  },
  async actualizarUsuario(id, datos) {
    return (await http.put(`/admin/usuarios/${encodeURIComponent(id)}`, datos)).data
  },
  async desactivarUsuario(id) {
    return http.delete(`/admin/usuarios/${encodeURIComponent(id)}`)
  },
  async cambiarEstadoUsuario(id, activo) {
    return (await http.patch(`/admin/usuarios/${encodeURIComponent(id)}/estado`, { activo })).data
  },
}
