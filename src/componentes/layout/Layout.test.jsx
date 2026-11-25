import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter, Route, Routes, Link, Outlet } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Layout from './Layout.jsx'

const mocks = vi.hoisted(() => ({ useApp: vi.fn() }))
vi.mock('../../hooks/useApp.js', () => ({ default: mocks.useApp }))

function Harness({ initialAviso }) {
  const [aviso, setAviso] = useState(initialAviso)
  mocks.useApp.mockReturnValue({
    estado: { carrito: [] }, usuario: null, aviso, setAviso, error: null, errorSesion: null,
    notificar: vi.fn(), logout: vi.fn(), reset: vi.fn(), apiMode: false,
    apiEstado: { cargando: false }, cargarDatosApi: vi.fn(),
  })
  return <MemoryRouter initialEntries={['/admin/uno']}>
    <Routes><Route element={<Layout />}>
      <Route path="/admin/uno" element={<><p role="alert">El campo es obligatorio.</p><Link to="/admin/dos">Cambiar de página</Link><Outlet /></>} />
      <Route path="/admin/dos" element={<p>Otra página</p>} />
    </Route></Routes>
  </MemoryRouter>
}

describe('notificaciones globales', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('cierra los mensajes de éxito a los 3 segundos y los errores a los 5', () => {
    const { unmount } = render(<Harness initialAviso={{ tipo: 'success', mensaje: 'Guardado' }} />)
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
    act(() => vi.advanceTimersByTime(3000))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    unmount()
    render(<Harness initialAviso={{ tipo: 'danger', mensaje: 'No se pudo guardar' }} />)
    expect(screen.getByRole('status')).toHaveTextContent('No se pudo guardar')
    act(() => vi.advanceTimersByTime(4999))
    expect(screen.getByRole('status')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('limpia el aviso al cambiar de ruta y permite cerrarlo manualmente', () => {
    const { unmount } = render(<Harness initialAviso={{ tipo: 'danger', mensaje: 'Error' }} />)
    fireEvent.click(screen.getByRole('link', { name: 'Cambiar de página' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('Otra página')).toBeInTheDocument()

    unmount()
    render(<Harness initialAviso={{ tipo: 'success', mensaje: 'Listo' }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('mantiene los errores de campo y limpia el temporizador al desmontar', () => {
    const { unmount } = render(<Harness initialAviso={{ tipo: 'danger', mensaje: 'Error global' }} />)
    expect(vi.getTimerCount()).toBe(1)
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('El campo es obligatorio.')
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
