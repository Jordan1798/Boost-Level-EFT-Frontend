import { useMemo, useState } from 'react'
import useApp from '../../hooks/useApp.js'
import PageTitle from '../../componentes/ui/PageTitle.jsx'
import { moneda } from '../../utils/moneda.js'

function fechaLocal(valor) {
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return ''
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export default function ReportesPage() {
  const { estado, apiMode, apiEstado, cargarDatosApi, usuario } = useApp()
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const ventas = useMemo(() => (estado.pedidos || []).filter((pedido) => pedido.estado === 'CONFIRMADO'), [estado.pedidos])
  const filtradas = useMemo(
    () => ventas.filter((pedido) => {
      const fecha = fechaLocal(pedido.creadoEn)
      return fecha && (!desde || fecha >= desde) && (!hasta || fecha <= hasta)
    }),
    [ventas, desde, hasta],
  )
  const resumen = useMemo(() => {
    const dias = new Map()
    const productos = new Map()
    let unidades = 0
    let descuentos = 0
    let total = 0
    for (const pedido of filtradas) {
      const dia = fechaLocal(pedido.creadoEn)
      dias.set(dia, (dias.get(dia) || 0) + Number(pedido.total || 0))
      descuentos += Number(pedido.descuento || 0)
      total += Number(pedido.total || 0)
      for (const linea of pedido.lineas || []) {
        const cantidad = Number(linea.cantidad || 0)
        unidades += cantidad
        const nombre = linea.nombre || linea.codigo || linea.productoId || 'Producto'
        const actual = productos.get(nombre) || { nombre, unidades: 0 }
        actual.unidades += cantidad
        productos.set(nombre, actual)
      }
    }
    return {
      dias: [...dias.entries()].sort(([a], [b]) => a.localeCompare(b)),
      productos: [...productos.values()].sort((a, b) => b.unidades - a.unidades || a.nombre.localeCompare(b.nombre)).slice(0, 5),
      unidades,
      descuentos,
      total,
    }
  }, [filtradas])
  const maxDia = Math.max(1, ...resumen.dias.map(([, importe]) => importe))
  const cargando = apiMode && apiEstado.cargando
  const error = apiMode && apiEstado.error

  return (
    <>
      <PageTitle eyebrow="ADMINISTRACIÓN" titulo="Reportes de ventas" />
      <p className="text-secondary mb-4">Indicadores calculados con compras confirmadas. Los intentos rechazados no se consideran ventas.</p>
      {cargando && <div className="panel mb-4" role="status">Cargando ventas desde el backend…</div>}
      {error && <div className="alert alert-danger mb-4" role="alert">
        <strong>No fue posible cargar el reporte.</strong> {apiEstado.error.mensaje}
        <button className="btn btn-sm btn-outline-danger ms-3" onClick={() => void cargarDatosApi(usuario)}>Reintentar</button>
      </div>}
      {(!apiMode || apiEstado.cargado) && !error && <>
        <form className="panel mb-4 reporte-filtros" onSubmit={(event) => event.preventDefault()} aria-label="Filtros del reporte">
          <div>
            <label htmlFor="reporte-desde" className="form-label">Desde</label>
            <input id="reporte-desde" className="form-control" type="date" value={desde} onChange={(event) => setDesde(event.target.value)} />
          </div>
          <div>
            <label htmlFor="reporte-hasta" className="form-label">Hasta</label>
            <input id="reporte-hasta" className="form-control" type="date" value={hasta} onChange={(event) => setHasta(event.target.value)} />
          </div>
          <button type="button" className="btn btn-outline-light align-self-end" onClick={() => { setDesde(''); setHasta('') }}>Limpiar fechas</button>
        </form>
        <div className="row g-3 mb-4">
          {[
            ['Total de ventas', moneda(resumen.total)],
            ['Compras confirmadas', filtradas.length],
            ['Unidades vendidas', resumen.unidades],
            ['Descuentos otorgados', moneda(resumen.descuentos)],
          ].map(([etiqueta, valor]) => <div className="col-sm-6 col-xl-3" key={etiqueta}>
            <div className="stat-card"><span>{etiqueta}</span><strong>{valor}</strong></div>
          </div>)}
        </div>
        <div className="row g-4">
          <section className="col-lg-7" aria-labelledby="reporte-diario-titulo">
            <div className="panel h-100">
              <h2 id="reporte-diario-titulo">Ventas por día</h2>
              {resumen.dias.length ? <div className="reporte-grafico" role="img" aria-label="Gráfico de ventas diarias">
                {resumen.dias.map(([dia, importe]) => <div className="reporte-barra-item" key={dia}>
                  <span>{moneda(importe)}</span>
                  <div className="reporte-barra-fondo"><div className="reporte-barra" style={{ height: `${Math.max(4, (importe / maxDia) * 100)}%` }} /></div>
                  <time dateTime={dia}>{dia}</time>
                </div>)}
              </div> : <p className="text-secondary mb-0">No hay ventas confirmadas para este período.</p>}
            </div>
          </section>
          <section className="col-lg-5" aria-labelledby="reporte-productos-titulo">
            <div className="panel h-100">
              <h2 id="reporte-productos-titulo">Productos más vendidos</h2>
              {resumen.productos.length ? <ol className="reporte-productos">
                {resumen.productos.map((producto) => <li key={producto.nombre}><span>{producto.nombre}</span><strong>{producto.unidades} un.</strong></li>)}
              </ol> : <p className="text-secondary mb-0">No hay productos vendidos en este período.</p>}
            </div>
          </section>
        </div>
      </>}
    </>
  )
}
