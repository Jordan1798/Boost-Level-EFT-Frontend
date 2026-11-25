import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import RutaAdmin from './RutaAdmin.jsx'

const mocks = vi.hoisted(() => ({ useApp: vi.fn() }))
vi.mock('../../hooks/useApp.js', () => ({ default: mocks.useApp }))

function Destino() {
  const location = useLocation()
  return <p>Ruta actual: {location.pathname}</p>
}

describe('rutas del VENDEDOR', () => {
  it.each(['/admin/usuarios', '/admin/productos/nuevo', '/admin/productos/AC001/editar'])('redirige %s fuera de las operaciones administrativas', (path) => {
    mocks.useApp.mockReturnValue({ usuario: { rol: 'vendedor' } })
    render(<MemoryRouter initialEntries={[path]}><Routes><Route element={<RutaAdmin />}>
      <Route path="/admin/*" element={<Destino />} />
    </Route></Routes></MemoryRouter>)
    expect(screen.getByText('Ruta actual: /admin/productos')).toBeInTheDocument()
  })

  it.each(['/admin/productos', '/admin/productos/AC001', '/admin/pedidos', '/admin/pedidos/boleta-1'])('conserva lectura en %s', (path) => {
    mocks.useApp.mockReturnValue({ usuario: { rol: 'vendedor' } })
    render(<MemoryRouter initialEntries={[path]}><Routes><Route element={<RutaAdmin />}>
      <Route path="/admin/*" element={<Destino />} />
    </Route></Routes></MemoryRouter>)
    expect(screen.getByText(`Ruta actual: ${path}`)).toBeInTheDocument()
  })
})
