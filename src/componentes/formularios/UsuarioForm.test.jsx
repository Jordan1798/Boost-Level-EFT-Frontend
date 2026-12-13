import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import UsuarioForm from './UsuarioForm.jsx'

describe('RUN en el formulario de usuario', () => {
  it('muestra ayudas contextuales y asocia su texto accesible a cada campo', () => {
    render(<UsuarioForm apiMode onGuardar={vi.fn()} />)

    const run = screen.getByRole('textbox', { name: 'RUN' })
    const password = screen.getByLabelText('Contraseña')
    expect(screen.getByText('Ingresa tu RUN con o sin puntos y guion.')).toBeInTheDocument()
    expect(run.getAttribute('aria-describedby')).toContain('run-ayuda')
    expect(screen.queryByText('La validación matemática del RUN no acredita tu identidad.')).not.toBeInTheDocument()
    expect(screen.getByText('Debe contener al menos 12 caracteres y no superar 72 bytes.')).toBeInTheDocument()
    expect(password.getAttribute('aria-describedby')).toContain('claveDemo-ayuda')
    expect(screen.queryByText(/Usa exclusivamente datos y claves ficticias/)).not.toBeInTheDocument()
  })

  it('muestra el error al escribir y evita enviar un dígito incorrecto', async () => {
    const user = userEvent.setup()
    const onGuardar = vi.fn()
    render(<UsuarioForm apiMode onGuardar={onGuardar} />)

    const run = screen.getByRole('textbox', { name: 'RUN' })
    await user.type(run, '12345678K')
    expect(run).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('El dígito verificador del RUN no es válido.')).toBeInTheDocument()
    expect(screen.queryByText('Ingresa tu RUN con o sin puntos y guion.')).not.toBeInTheDocument()
    expect(run).toHaveAttribute('aria-describedby', 'run-error')

    await user.click(screen.getByRole('button', { name: /Crear cuenta/i }))
    expect(onGuardar).not.toHaveBeenCalled()

    await user.clear(run)
    await user.type(run, '12.345.678-5')
    expect(run).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByText('El dígito verificador del RUN no es válido.')).not.toBeInTheDocument()
    expect(screen.getByText('Ingresa tu RUN con o sin puntos y guion.')).toBeInTheDocument()
    expect(run.getAttribute('aria-describedby')).toContain('run-ayuda')
  })
})
