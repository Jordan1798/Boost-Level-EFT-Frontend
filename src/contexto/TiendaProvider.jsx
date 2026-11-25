import { useCallback, useRef, useState, useEffect } from 'react'
import { crearRepositorio } from '../repositories/tienda.repository.js'
import { crearStorage } from '../repositories/storage.adapter.js'
import { boostLevelApi } from '../api/boostlevel.api.js'
import { mapearUsuario, mapearVenta } from '../api/mappers.js'
import { mensajeApi } from '../api/http.js'

import TiendaContext from './TiendaContext.js'

export default function TiendaProvider({ children, repository, apiMode = false }) {
  const [repo] = useState(() => {
    const creado = repository || crearRepositorio(crearStorage(() => window.localStorage))
    if (apiMode && !repository) creado.prepararModoApi()
    return creado
  })
  const [snapshot, setSnapshot] = useState(() => repo.getSnapshot())
  // Como el carrito de clases: React muestra el estado y setState actualiza la vista.
  // El repositorio avisa solo después de guardar correctamente el cambio completo.
  useEffect(() => repo.suscribir(() => setSnapshot(repo.getSnapshot())), [repo])
  const [aviso, setAviso] = useState(null)
  const [apiEstado, setApiEstado] = useState({ cargando: Boolean(apiMode), cargado: false, error: null, usuarios: [], pedidos: [] })
  const solicitudActual = useRef(0)
  const cargarDatosApi = useCallback(async (usuario = null) => {
    const numeroSolicitud = ++solicitudActual.current
    setApiEstado((actual) => ({ ...actual, cargando: true, error: null }))
    try {
      const [categorias, productosPublicos] = await Promise.all([
        boostLevelApi.listarCategorias(),
        boostLevelApi.listarProductos(),
      ])
      let productos = productosPublicos
      let categoriasFinales = categorias
      let usuarios = []
      let pedidos = []
      if (['admin', 'vendedor'].includes(usuario?.rol)) {
        productos = await boostLevelApi.listarProductosAdmin()
        pedidos = (await boostLevelApi.listarVentasAdmin()).map(mapearVenta)
      }
      if (usuario?.rol === 'admin') {
        categoriasFinales = await boostLevelApi.listarCategoriasAdmin()
        usuarios = (await boostLevelApi.listarUsuariosAdmin()).map(mapearUsuario)
      } else if (usuario?.rol === 'cliente') {
        pedidos = (await boostLevelApi.listarMisCompras()).map(mapearVenta)
      }
      if (numeroSolicitud !== solicitudActual.current) return { ok: true, obsoleta: true }
      repo.reemplazarCatalogo(categoriasFinales, productos)
      setApiEstado({ cargando: false, cargado: true, error: null, usuarios, pedidos })
      return { ok: true }
    } catch (error) {
      if (numeroSolicitud !== solicitudActual.current) return { ok: true, obsoleta: true }
      const detalle = mensajeApi(error)
      setApiEstado((actual) => ({ ...actual, cargando: false, cargado: false, error: detalle }))
      return { ok: false, error: detalle }
    }
  }, [repo])
  function actualizarPrivado(cambio) {
    setApiEstado((actual) => ({ ...actual, ...(typeof cambio === 'function' ? cambio(actual) : cambio) }))
  }
  const estado = apiMode
    ? { ...snapshot.estado, usuarios: apiEstado.usuarios, pedidos: apiEstado.pedidos }
    : snapshot.estado
  return (
    <TiendaContext.Provider
      value={{
        ...snapshot,
        estado,
        error: apiMode ? apiEstado.error : snapshot.error,
        repo,
        aviso,
        setAviso,
        apiMode,
        apiEstado,
        cargarDatosApi,
        actualizarPrivado,
      }}
    >
      {children}
    </TiendaContext.Provider>
  )
}
