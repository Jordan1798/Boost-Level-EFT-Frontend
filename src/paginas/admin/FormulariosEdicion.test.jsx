import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'

const mocks = vi.hoisted(() => ({ useApp: vi.fn() }))
vi.mock('../../hooks/useApp.js', () => ({ default: mocks.useApp }))
import ProductoFormPage from './ProductoFormPage.jsx'
import UsuarioFormPage from './UsuarioFormPage.jsx'

const producto = {
  id: 'P01', codigo: 'P01', nombre: 'Producto base', descripcion: 'Descripción',
  categoriaId: 'C1', precio: 10000, stock: 5, precioOferta: null, umbralCritico: null,
  imagen: 'img/producto.png', activo: true,
}
const usuario = {
  id: 'U01', nombre: 'Ana', apellidos: 'Prueba', correo: 'ana@gmail.com',
  fechaNacimiento: '1990-01-01', run: '123456785', regionId: 'Metropolitana de Santiago',
  comunaId: 'Santiago', direccion: 'Calle 1', claveDemo: 'clave', rol: 'cliente', activo: true,
}
const servicios = { guardarProducto: vi.fn(() => ({ ok: true })), guardarUsuario: vi.fn(() => ({ ok: true })) }
const app = (productos = [], usuarios = [], cargando = true) => ({
  estado: { productos, usuarios, categorias: [{ id: 'C1', nombre: 'Categoría', activo: true }] },
  apiEstado: { cargando }, apiMode: true, servicios, notificar: vi.fn(),
})

function renderForm(ruta, appState, elemento) {
  mocks.useApp.mockReturnValue(appState)
  return render(<MemoryRouter initialEntries={[ruta]}><Routes>
    <Route path="/admin/productos/:id/editar" element={elemento || <ProductoFormPage />} />
    <Route path="/admin/usuarios/:id/editar" element={<UsuarioFormPage />} />
    <Route path="/admin/productos/:id" element={<p>Detalle producto</p>} />
    <Route path="/admin/usuarios" element={<p>Listado usuarios</p>} />
  </Routes></MemoryRouter>)
}

describe('formularios de edición con carga diferida', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('espera la carga inicial y restaura los valores del producto al llegar los datos', async () => {
    const view = renderForm('/admin/productos/P01/editar', app())
    expect(screen.getByRole('status')).toHaveTextContent('Cargando producto')
    view.rerender(<MemoryRouter initialEntries={['/admin/productos/P01/editar']}><Routes>
      <Route path="/admin/productos/:id/editar" element={<ProductoFormPage />} />
    </Routes></MemoryRouter>)
    mocks.useApp.mockReturnValue(app([producto]))
    view.rerender(<MemoryRouter initialEntries={['/admin/productos/P01/editar']}><Routes>
      <Route path="/admin/productos/:id/editar" element={<ProductoFormPage />} />
    </Routes></MemoryRouter>)
    expect(await screen.findByLabelText('Nombre')).toHaveValue('Producto base')
    expect(screen.getByLabelText('Código')).toHaveValue('P01')
    expect(screen.getByLabelText('Código')).toHaveAttribute('readonly')
  })

  it('guarda la edición del producto restaurado con su identificador', async () => {
    renderForm('/admin/productos/P01/editar', app([producto], [], false))
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Producto actualizado' } })
    fireEvent.click(screen.getByRole('button', { name: /Guardar producto/ }))
    await waitFor(() => expect(servicios.guardarProducto).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Producto actualizado', precio: 10000, stock: 5 }),
      'P01',
    ))
  })

  it('muestra inexistente después de una carga finalizada sin producto', () => {
    renderForm('/admin/productos/ausente/editar', app([], [], false))
    expect(screen.getByText('Producto no encontrado')).toBeInTheDocument()
  })

  it('espera usuarios, inicializa su formulario al recargar y guarda su edición', async () => {
    const { rerender } = renderForm('/admin/usuarios/U01/editar', app())
    expect(screen.getByRole('status')).toHaveTextContent('Cargando usuario')
    mocks.useApp.mockReturnValue(app([], [usuario], false))
    rerender(<MemoryRouter initialEntries={['/admin/usuarios/U01/editar']}><Routes>
      <Route path="/admin/usuarios/:id/editar" element={<UsuarioFormPage />} />
    </Routes></MemoryRouter>)
    expect(await screen.findByLabelText('Nombre')).toHaveValue('Ana')
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana editada' } })
    fireEvent.click(screen.getByRole('button', { name: /Guardar usuario/ }))
    await waitFor(() => expect(servicios.guardarUsuario).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Ana editada' }), 'U01',
    ))
  })

  it('muestra usuario inexistente cuando la carga ya terminó', () => {
    renderForm('/admin/usuarios/ausente/editar', app([], [], false))
    expect(screen.getByText('Usuario no encontrado')).toBeInTheDocument()
  })
})
