import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import TiendaContext from '../../contexto/TiendaContext.js'
import SesionContext from '../../contexto/SesionContext.js'
import ReportesPage from './ReportesPage.jsx'

function mostrar(pedidos) {
  const tienda = {
    apiMode: true,
    estado: { pedidos, productos: [], categorias: [], usuarios: [] },
    apiEstado: { cargando: false, cargado: true, error: null, pedidos, usuarios: [] },
    cargarDatosApi: () => {},
  }
  return render(<MemoryRouter><TiendaContext.Provider value={tienda}>
    <SesionContext.Provider value={{ usuario: { rol: 'admin' } }}><ReportesPage /></SesionContext.Provider>
  </TiendaContext.Provider></MemoryRouter>)
}

const pedidos = [
  { id: 'a', estado: 'CONFIRMADO', creadoEn: '2026-11-20T12:00:00Z', total: 23992, descuento: 5998, lineas: [{ nombre: 'Catan', cantidad: 2 }] },
  { id: 'b', estado: 'CONFIRMADO', creadoEn: '2026-11-21T12:00:00Z', total: 10000, descuento: 0, lineas: [{ nombre: 'Catan', cantidad: 1 }, { nombre: 'Azul', cantidad: 1 }] },
  { id: 'c', estado: 'RECHAZADO', creadoEn: '2026-11-21T12:00:00Z', total: 90000, descuento: 0, lineas: [{ nombre: 'Azul', cantidad: 9 }] },
]

describe('Reportes de ventas', () => {
  it('calcula indicadores, ventas diarias y productos solo con compras confirmadas', () => {
    mostrar(pedidos)
    expect(screen.getByText('Total de ventas')).toBeInTheDocument()
    expect(screen.getByText('$33.992')).toBeInTheDocument()
    expect(screen.getByText('$5.998')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Gráfico de ventas diarias' })).toBeInTheDocument()
    const ranking = screen.getByRole('list')
    expect(within(ranking).getAllByRole('listitem')[0]).toHaveTextContent('Catan3 un.')
  })

  it('filtra el período y limpia las fechas', () => {
    mostrar(pedidos)
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-11-21' } })
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-11-21' } })
    expect(within(screen.getByText('Total de ventas').parentElement).getByText('$10.000')).toBeInTheDocument()
    expect(within(screen.getByText('Descuentos otorgados').parentElement).getByText('$0')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar fechas' }))
    expect(screen.getByText('$33.992')).toBeInTheDocument()
  })

  it('muestra estado vacío si el período no tiene ventas', () => {
    mostrar([])
    expect(screen.getByText('No hay ventas confirmadas para este período.')).toBeInTheDocument()
    expect(screen.getByText('No hay productos vendidos en este período.')).toBeInTheDocument()
  })
})
