import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import DashboardPage from './DashboardPage.jsx'
import TiendaContext from '../../contexto/TiendaContext.js'
import SesionContext from '../../contexto/SesionContext.js'

function mostrar(apiEstado) {
  const tienda = {
    apiMode: true,
    estado: { pedidos: [], productos: [], categorias: [], usuarios: [] },
    apiEstado,
    repo: {},
    cargarDatosApi: vi.fn(),
    actualizarPrivado: vi.fn(),
  }
  const sesion = { usuario: { rol: 'admin' }, actualizarSesion: vi.fn() }
  return render(
    <MemoryRouter>
      <TiendaContext.Provider value={tienda}>
        <SesionContext.Provider value={sesion}><DashboardPage /></SesionContext.Provider>
      </TiendaContext.Provider>
    </MemoryRouter>,
  )
}

describe('estado de datos del dashboard API', () => {
  it('distingue carga y error de conexión de un resultado vacío', () => {
    const { rerender } = mostrar({ cargando: true, cargado: false, error: null, pedidos: [], usuarios: [] })
    expect(screen.getByRole('status')).toHaveTextContent('Cargando ventas')
    expect(screen.queryByText('Ventas simuladas')).not.toBeInTheDocument()

    rerender(
      <MemoryRouter>
        <TiendaContext.Provider value={{
          apiMode: true,
          estado: { pedidos: [], productos: [], categorias: [], usuarios: [] },
          apiEstado: { cargando: false, cargado: false, error: { mensaje: 'Servidor no disponible' }, pedidos: [], usuarios: [] },
          repo: {}, cargarDatosApi: vi.fn(), actualizarPrivado: vi.fn(),
        }}>
          <SesionContext.Provider value={{ usuario: { rol: 'admin' } }}><DashboardPage /></SesionContext.Provider>
        </TiendaContext.Provider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Servidor no disponible')
    expect(screen.queryByText('Ventas simuladas')).not.toBeInTheDocument()
  })

  it('muestra cero como dato cargado cuando la respuesta real está vacía', () => {
    mostrar({ cargando: false, cargado: true, error: null, pedidos: [], usuarios: [] })
    expect(screen.getByRole('status')).toHaveTextContent('No hay pedidos registrados todavía')
    expect(screen.getByText('Ventas simuladas')).toBeInTheDocument()
    expect(screen.getByText('Pedidos confirmados')).toBeInTheDocument()
  })
})
