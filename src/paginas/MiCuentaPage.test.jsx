import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MiCuentaPage from './MiCuentaPage.jsx'

const mocks = vi.hoisted(() => ({ useApp: vi.fn() }))
vi.mock('../hooks/useApp.js', () => ({ default: mocks.useApp }))

const perfil = { id: 'cliente-1', run: '12345678K', nombre: 'Cliente', apellidos: 'Prueba', correo: 'cliente@duoc.cl',
  fechaNacimiento: '1998-01-01', regionId: 'Metropolitana de Santiago', comunaId: 'Santiago', direccion: 'Calle 1', rol: 'cliente', activo: true }
const compra = { id: '12345678-1234-1234-1234-123456789abc', creadoEn: '2026-11-24T12:00:00Z', estado: 'CONFIRMADO', total: 29_990,
  descuento: 0, subtotal: 29_990, costoEntrega: 0, clienteId: 'cliente-1', contacto: { nombre: 'Cliente', apellidos: 'Prueba', correo: 'cliente@duoc.cl' },
  entrega: { modalidad: 'retiro' }, lineas: [{ productoId: 'CATAN1', codigo: 'CATAN1', nombre: 'Catan', precioUnitario: 29_990, cantidad: 1, subtotal: 29_990 }] }

describe('Mi cuenta del cliente', () => {
  const services = {
    obtenerPerfilPropio: vi.fn(async () => ({ ok: true, data: perfil })),
    guardarDatosPropios: vi.fn(async () => ({ ok: true, data: perfil })),
    obtenerBoletaPropia: vi.fn(async () => ({ ok: true, data: compra })),
  }
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useApp.mockReturnValue({ usuario: perfil, estado: { pedidos: [] }, apiMode: true,
      apiEstado: { cargando: false, cargado: true, error: null, pedidos: [compra] }, servicios: services, notificar: vi.fn() })
  })

  it('carga el perfil propio, guarda campos editables y muestra la boleta del historial', async () => {
    render(<MiCuentaPage />)
    expect(await screen.findByLabelText('Nombre')).toHaveValue('Cliente')
    expect(screen.getByRole('heading', { name: 'Historial de compras' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Cliente actualizado' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Guardar datos personales' })))
    expect(services.guardarDatosPropios).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Cliente actualizado' }))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Ver comprobante' })))
    expect(await services.obtenerBoletaPropia).toHaveBeenCalledWith(compra.id)
    expect(await screen.findByText('COMPROBANTE SIMULADO')).toBeInTheDocument()
    expect(screen.getAllByText('$29.990')).toHaveLength(5)
  })

  it.each([
    ['admin', true],
    ['vendedor', false],
    ['cliente', false],
  ])('espera el perfil del backend y recupera los datos de %s después de restaurar la sesión', async (rol, adminPanel) => {
    let completar
    services.obtenerPerfilPropio.mockReturnValueOnce(new Promise((resolve) => { completar = resolve }))
    const usuarioSesion = { ...perfil, id: `${rol}-1`, nombre: 'Nombre de sesión', apellidos: '',
      regionId: '', comunaId: '', direccion: '', rol }
    const perfilServidor = { ...perfil, id: `${rol}-1`, nombre: 'Nombre persistido', apellidos: 'Apellido guardado',
      regionId: 'Valparaíso', comunaId: 'Viña del Mar', direccion: 'Avenida 123', rol }
    mocks.useApp.mockReturnValue({ usuario: usuarioSesion, estado: { pedidos: [] }, apiMode: true,
      apiEstado: { cargando: false, cargado: true, error: null, pedidos: [] }, servicios: services, notificar: vi.fn() })

    render(<MiCuentaPage adminPanel={adminPanel} />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando perfil')
    expect(screen.queryByLabelText('Apellidos')).not.toBeInTheDocument()

    await act(async () => completar({ ok: true, data: perfilServidor }))
    expect(screen.getByLabelText('Nombre')).toHaveValue('Nombre persistido')
    expect(screen.getByLabelText('Apellidos')).toHaveValue('Apellido guardado')
    expect(screen.getByLabelText('Región')).toHaveValue('Valparaíso')
    expect(screen.getByLabelText('Comuna')).toHaveValue('Viña del Mar')
    expect(screen.getByLabelText('Dirección')).toHaveValue('Avenida 123')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    if (rol === 'cliente') expect(screen.getByRole('heading', { name: 'Historial de compras' })).toBeInTheDocument()
    else expect(screen.queryByRole('heading', { name: 'Historial de compras' })).not.toBeInTheDocument()
    if (adminPanel) expect(screen.getByRole('heading', { name: 'Mi perfil' })).toBeInTheDocument()
    expect(services.obtenerPerfilPropio).toHaveBeenCalled()
  })

  it('no muestra un formulario vacío cuando falla la carga del perfil', async () => {
    services.obtenerPerfilPropio.mockResolvedValueOnce({ ok: false, error: { mensaje: 'Perfil no disponible.' } })
    render(<MiCuentaPage />)
    expect(await screen.findByText('Perfil no disponible.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Apellidos')).not.toBeInTheDocument()
  })

  it('muestra el estado de carga del historial y no lo confunde con uno vacío', () => {
    services.obtenerPerfilPropio.mockReturnValueOnce(new Promise(() => {}))
    mocks.useApp.mockReturnValue({ usuario: perfil, estado: { pedidos: [] }, apiMode: true,
      apiEstado: { cargando: true, cargado: false, error: null, pedidos: [] }, servicios: services, notificar: vi.fn() })
    render(<MiCuentaPage />)
    expect(screen.getByText('Cargando historial...')).toBeInTheDocument()
    expect(screen.queryByText('Aún no tienes compras confirmadas.')).not.toBeInTheDocument()
  })

  it('distingue un error de consulta de un historial vacío', () => {
    services.obtenerPerfilPropio.mockReturnValueOnce(new Promise(() => {}))
    mocks.useApp.mockReturnValue({ usuario: perfil, estado: { pedidos: [] }, apiMode: true,
      apiEstado: { cargando: false, cargado: false, error: { mensaje: 'No fue posible conectar.' }, pedidos: [] }, servicios: services, notificar: vi.fn() })
    render(<MiCuentaPage />)
    expect(screen.getByRole('alert')).toHaveTextContent('No fue posible cargar el historial.')
    expect(screen.getByRole('alert')).toHaveTextContent('No fue posible conectar.')
    expect(screen.queryByText('Aún no tienes compras confirmadas.')).not.toBeInTheDocument()
  })

  it('muestra historial vacío solo después de una respuesta exitosa vacía', () => {
    services.obtenerPerfilPropio.mockReturnValueOnce(new Promise(() => {}))
    mocks.useApp.mockReturnValue({ usuario: perfil, estado: { pedidos: [] }, apiMode: true,
      apiEstado: { cargando: false, cargado: true, error: null, pedidos: [] }, servicios: services, notificar: vi.fn() })
    render(<MiCuentaPage />)
    expect(screen.getByText('Aún no tienes compras confirmadas.')).toBeInTheDocument()
  })
})
