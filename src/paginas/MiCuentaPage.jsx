import { useEffect, useRef, useState } from 'react'
import useApp from '../hooks/useApp.js'
import PageTitle from '../componentes/ui/PageTitle.jsx'
import Campo from '../componentes/ui/Campo.jsx'
import Direccion from '../componentes/formularios/Direccion.jsx'
import ErrorMensaje from '../componentes/ui/ErrorMensaje.jsx'
import Comprobante from '../componentes/pedidos/Comprobante.jsx'
import { fechaCorta, moneda } from '../utils/moneda.js'

export default function MiCuentaPage({ adminPanel = false } = {}) {
  const { usuario, estado, apiMode, apiEstado, servicios, notificar } = useApp()
  const [datos, setDatos] = useState({ nombre: apiMode ? '' : usuario?.nombre || '', apellidos: apiMode ? '' : usuario?.apellidos || '',
    regionId: apiMode ? '' : usuario?.regionId || '', comunaId: apiMode ? '' : usuario?.comunaId || '', direccion: apiMode ? '' : usuario?.direccion || '' })
  const [perfilEstado, setPerfilEstado] = useState(apiMode ? 'cargando' : 'listo')
  const [perfilUsuarioId, setPerfilUsuarioId] = useState(apiMode ? null : usuario?.id)
  const serviciosRef = useRef(servicios)
  serviciosRef.current = servicios
  const [error, setError] = useState(null)
  const [boleta, setBoleta] = useState(null)
  const [boletaError, setBoletaError] = useState(null)

  useEffect(() => {
    let vigente = true
    if (apiMode) {
      setPerfilEstado('cargando')
      setDatos({ nombre: '', apellidos: '', regionId: '', comunaId: '', direccion: '' })
      serviciosRef.current.obtenerPerfilPropio().then((resultado) => {
        if (!vigente) return
        if (resultado.ok) {
          setDatos({ nombre: resultado.data.nombre || '', apellidos: resultado.data.apellidos || '',
            regionId: resultado.data.regionId || '', comunaId: resultado.data.comunaId || '', direccion: resultado.data.direccion || '' })
          setPerfilUsuarioId(usuario?.id)
          setPerfilEstado('listo')
        } else {
          setError(resultado.error)
          setPerfilUsuarioId(usuario?.id)
          setPerfilEstado('error')
        }
      }).catch((fallo) => {
        if (!vigente) return
        setError({ mensaje: fallo?.message || 'No fue posible cargar el perfil.' })
        setPerfilUsuarioId(usuario?.id)
        setPerfilEstado('error')
      })
    }
    return () => { vigente = false }
  }, [apiMode, usuario?.id])

  async function guardar(e) {
    e.preventDefault()
    const resultado = await servicios.guardarDatosPropios(datos)
    setError(resultado.ok ? null : resultado.error)
    if (resultado.ok) notificar(resultado, 'Perfil actualizado.')
  }

  async function verBoleta(id) {
    setBoletaError(null)
    const resultado = await servicios.obtenerBoletaPropia(id)
    if (resultado.ok) setBoleta(resultado.data)
    else setBoletaError(resultado.error)
  }

  const compras = usuario?.rol === 'cliente' ? (apiMode ? apiEstado.pedidos : estado.pedidos.filter((p) => p.clienteId === usuario.id)) : []
  return <div className="container page-section">
    <PageTitle eyebrow={usuario?.rol === 'cliente' ? 'CLIENTE' : usuario?.rol === 'vendedor' ? 'VENDEDOR' : 'ADMINISTRADOR'} titulo={adminPanel ? 'Mi perfil' : 'Mi cuenta'} />
    <section className="panel mb-4" aria-labelledby="perfil-titulo">
      <h2 id="perfil-titulo">Datos personales</h2>
      <p className="text-secondary">{usuario?.correo} · {usuario?.rol?.toUpperCase()}</p>
      <ErrorMensaje error={error} />
      {apiMode && (perfilEstado === 'cargando' || perfilUsuarioId !== usuario?.id) ? <p role="status">Cargando perfil…</p> : perfilEstado === 'error' ? null : <form onSubmit={guardar} noValidate>
        <div className="row"><div className="col-md-6"><Campo nombre="nombre" label="Nombre" value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} /></div>
          <div className="col-md-6"><Campo nombre="apellidos" label="Apellidos" value={datos.apellidos} onChange={(e) => setDatos({ ...datos, apellidos: e.target.value })} /></div></div>
        <Direccion valores={datos} onChange={setDatos} errores={error?.campos} />
        <button className="btn btn-boost" type="submit">{adminPanel ? 'Guardar perfil' : 'Guardar datos personales'}</button>
      </form>}
    </section>
    {usuario?.rol === 'cliente' && <section className="panel" aria-labelledby="historial-titulo">
      <h2 id="historial-titulo">Historial de compras</h2>
      {apiMode && apiEstado.cargando ? <p role="status">Cargando historial...</p>
        : apiMode && apiEstado.error ? <div role="alert"><strong>No fue posible cargar el historial.</strong> {apiEstado.error.mensaje}</div>
          : apiMode && !apiEstado.cargado ? <p role="status">Cargando historial...</p>
            : compras.length ? <div className="table-responsive"><table className="table"><thead><tr><th>Comprobante</th><th>Fecha</th><th>Estado</th><th>Total</th><th></th></tr></thead>
        <tbody>{compras.map((compra) => <tr key={compra.id}><td>#{compra.id.slice(0, 8).toUpperCase()}</td><td>{fechaCorta(compra.creadoEn)}</td><td>{compra.estado}</td><td>{moneda(compra.total)}</td><td><button className="btn btn-sm btn-outline-light" onClick={() => void verBoleta(compra.id)}>Ver comprobante</button></td></tr>)}</tbody></table></div>
              : <p className="text-secondary">Aún no tienes compras confirmadas.</p>}
      {boletaError && <ErrorMensaje error={boletaError} />}
      {boleta && <div className="mt-4"><Comprobante pedido={boleta} /></div>}
    </section>}
  </div>
}
