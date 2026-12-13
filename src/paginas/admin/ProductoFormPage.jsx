import { useParams, useNavigate, Link } from 'react-router'
import useApp from '../../hooks/useApp.js'

import { useEffect, useState } from 'react'
import NoEncontrado from '../../componentes/ui/NoEncontrado.jsx'
import PageTitle from '../../componentes/ui/PageTitle.jsx'
import ErrorMensaje from '../../componentes/ui/ErrorMensaje.jsx'
import Campo from '../../componentes/ui/Campo.jsx'
import Icono from '../../componentes/ui/Icono.jsx'
import { imagen } from '../../utils/moneda.js'

export default function ProductoFormPage() {
  const { id } = useParams()
  const { estado, servicios, notificar, apiMode, apiEstado } = useApp()
  const navigate = useNavigate()
  const producto = estado.productos.find((p) => p.id === id)
  const [datos, setDatos] = useState(() => ({
    codigo: producto?.codigo || '',
    nombre: producto?.nombre || '',
    descripcion: producto?.descripcion || '',
    categoriaId: producto?.categoriaId || '',
    precio: String(producto?.precio ?? ''),
    stock: String(producto?.stock ?? ''),
    precioOferta: String(producto?.precioOferta ?? ''),
    umbralCritico: String(producto?.umbralCritico ?? ''),
    imagen: producto?.imagen || 'img/logo.svg',
  }))
  const [error, setError] = useState(null)
  const [archivoImagen, setArchivoImagen] = useState(null)
  const [vistaPrevia, setVistaPrevia] = useState(null)
  const [guardando, setGuardando] = useState(false)
  useEffect(() => {
    if (!producto) return
    setDatos({
      codigo: producto.codigo || '',
      nombre: producto.nombre || '',
      descripcion: producto.descripcion || '',
      categoriaId: producto.categoriaId || '',
      precio: String(producto.precio ?? ''),
      stock: String(producto.stock ?? ''),
      precioOferta: String(producto.precioOferta ?? ''),
      umbralCritico: String(producto.umbralCritico ?? ''),
      imagen: producto.imagen || 'img/logo.svg',
    })
  }, [producto])
  useEffect(() => {
    if (!archivoImagen) { setVistaPrevia(null); return undefined }
    const url = URL.createObjectURL(archivoImagen)
    setVistaPrevia(url)
    return () => URL.revokeObjectURL(url)
  }, [archivoImagen])
  if (id && !producto && apiMode && apiEstado?.cargando) {
    return <main className="container py-5" role="status">Cargando producto…</main>
  }
  if (id && !producto) return <NoEncontrado titulo="Producto no encontrado" />
  function guardar(e) {
    e.preventDefault()
    const num = (key, opcional = false) => (datos[key] === '' ? (opcional ? null : NaN) : Number(datos[key]))
    const completar = (result) => {
      if (result.ok) {
        notificar(result, 'Producto guardado.')
        navigate(`/admin/productos/${datos.codigo.trim().toUpperCase()}`)
      } else setError(result.error)
    }
    const payload = (imagenFinal) => ({
      ...datos,
      imagen: imagenFinal,
      precio: num('precio'),
      stock: num('stock'),
      precioOferta: num('precioOferta', true),
      umbralCritico: num('umbralCritico', true),
    })
    if (!archivoImagen) {
      const result = servicios.guardarProducto(payload(datos.imagen), id || null)
      if (result && typeof result.then === 'function') void result.then(completar)
      else completar(result)
      return
    }
    if (typeof servicios.subirImagenProducto !== 'function') {
      setError({ mensaje: 'La carga de imágenes requiere el modo API conectado al backend.' })
      return
    }
    setGuardando(true)
    void (async () => {
      try {
        const subida = await servicios.subirImagenProducto(archivoImagen)
        if (!subida.ok) { setError(subida.error); return }
        completar(await servicios.guardarProducto(payload(subida.data.url), id || null))
      } catch {
        setError({ mensaje: 'No fue posible guardar el producto. Revisa la conexión e inténtalo nuevamente.' })
      } finally { setGuardando(false) }
    })()
  }
  const campos = [
    ['codigo', 'Código', 'text'],
    ['nombre', 'Nombre', 'text'],
    ['precio', 'Precio base CLP', 'number'],
    ['stock', 'Stock disponible', 'number'],
    ['precioOferta', 'Precio de oferta (opcional)', 'number'],
    ['umbralCritico', 'Umbral crítico (opcional)', 'number'],
  ]
  const fotos = [...new Set(estado.productos.map((p) => p.imagen)), 'img/logo.svg'].filter(
    (x, i, a) => a.indexOf(x) === i,
  )
  return (
    <>
      <PageTitle eyebrow="PRODUCTOS" titulo={id ? 'Editar producto' : 'Nuevo producto'} />
      <form className="panel" onSubmit={guardar} noValidate>
        <ErrorMensaje error={error} />
        <div className="row">
          {campos.map(([key, label, type]) => (
            <div className="col-md-6" key={key}>
              <Campo
                nombre={key}
                label={label}
                type={type}
                min={type === 'number' ? '0' : undefined}
                step={type === 'number' ? '1' : undefined}
                readOnly={key === 'codigo' && Boolean(id)}
                value={datos[key]}
                error={error?.campos?.[key]}
                onChange={(e) => setDatos({ ...datos, [key]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <Campo nombre="categoriaId" label="Categoría" error={error?.campos?.categoriaId}>
          {(props) => (
            <select
              {...props}
              className="form-select"
              value={datos.categoriaId}
              onChange={(e) => setDatos({ ...datos, categoriaId: e.target.value })}
            >
              <option value="">Selecciona categoría</option>
              {estado.categorias
                .filter((c) => c.activo)
                .map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.nombre}
                  </option>
                ))}
            </select>
          )}
        </Campo>
        <Campo nombre="imagen" label="Imagen del catálogo" error={error?.campos?.imagen}>
          {(props) => (
            <select
              {...props}
              className="form-select"
              value={datos.imagen}
              onChange={(e) => setDatos({ ...datos, imagen: e.target.value })}
            >
              {fotos.map((f) => (
                <option key={f} value={f}>
                  {f.replace('img/', '')}
                </option>
              ))}
            </select>
          )}
        </Campo>
        <div className="mb-3">
          <label className="form-label" htmlFor="archivo-imagen-producto">Seleccionar imagen nueva</label>
          <input
            id="archivo-imagen-producto"
            className="form-control"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={(e) => {
              const archivo = e.target.files?.[0] || null
              setError(null)
              if (archivo && !['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
                setError({ mensaje: 'Selecciona un archivo JPG, PNG o WEBP.' })
                e.target.value = ''
                setArchivoImagen(null)
              } else if (archivo && archivo.size > 5 * 1024 * 1024) {
                setError({ mensaje: 'La imagen supera el límite de 5 MB.' })
                e.target.value = ''
                setArchivoImagen(null)
              } else setArchivoImagen(archivo)
            }}
          />
          <small className="text-secondary">JPG/JPEG, PNG o WEBP; máximo 5 MB. La validación final se realiza en el backend.</small>
          <div className="mt-3" aria-live="polite">
            <img
              src={vistaPrevia || imagen(datos.imagen)}
              alt="Vista previa de la imagen del producto"
              style={{ width: 160, height: 120, objectFit: 'contain', borderRadius: 8 }}
            />
          </div>
        </div>
        <Campo nombre="descripcion" label="Descripción" error={error?.campos?.descripcion}>
          {(props) => (
            <textarea
              {...props}
              className="form-control"
              rows={4}
              maxLength={500}
              value={datos.descripcion}
              onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })}
            />
          )}
        </Campo>
        <button className="btn btn-boost" type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar producto'} <Icono nombre="check" />
        </button>
        <Link className="btn btn-outline-light ms-2" to="/admin/productos">
          Cancelar
        </Link>
      </form>
    </>
  )
}
