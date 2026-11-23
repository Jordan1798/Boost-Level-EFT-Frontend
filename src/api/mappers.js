export function mapearUsuario(respuesta) {
  if (!respuesta) return null
  return {
    id: respuesta.id,
    run: respuesta.run ?? null,
    nombre: respuesta.nombre,
    apellidos: respuesta.apellidos,
    correo: respuesta.correo,
    fechaNacimiento: respuesta.fechaNacimiento ?? null,
    regionId: respuesta.region ?? '',
    comunaId: respuesta.comuna ?? '',
    direccion: respuesta.direccion ?? '',
    rol: String(respuesta.rol || '').toLowerCase(),
    activo: respuesta.activo ?? true,
  }
}

export function mapearVenta(venta) {
  return {
    id: venta.id,
    intentoId: venta.intentoId,
    creadoEn: venta.creadoEn,
    estado: venta.estado,
    clienteCorreo: venta.clienteCorreo,
    clienteId: venta.clienteCorreo || null,
    contacto: {
      nombre: venta.contactoNombre,
      apellidos: venta.contactoApellidos,
      correo: venta.contactoCorreo,
    },
    entrega: {
      modalidad: String(venta.modalidadEntrega || '').toLowerCase(),
      regionId: venta.regionEntrega || '',
      comunaId: venta.comunaEntrega || '',
      direccion: venta.direccionEntrega || '',
    },
    subtotal: venta.subtotal,
    descuento: venta.descuento,
    costoEntrega: venta.costoEntrega,
    total: venta.total,
    lineas: (venta.detalles || []).map((detalle) => ({
      productoId: detalle.codigoProducto,
      codigo: detalle.codigoProducto,
      nombre: detalle.nombreProducto,
      precioLista: detalle.precioLista,
      precioUnitario: detalle.precioUnitario,
      cantidad: detalle.cantidad,
      subtotal: detalle.subtotal,
    })),
  }
}
