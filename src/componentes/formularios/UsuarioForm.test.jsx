import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import UsuarioForm from './UsuarioForm.jsx'

describe('RUN en el formulario de usuario', () => {
  it('muestra el error al escribir y evita enviar un dígito incorrecto', async () => {
    const user = userEvent.setup()
    const onGuardar = vi.fn()
    render(<UsuarioForm apiMode onGuardar={onGuardar} />)

    const run = screen.getByRole('textbox', { name: 'RUN' })
    await user.type(run, '12345678K')
    expect(run).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('El dígito verificador del RUN no es válido.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Crear cuenta/i }))
    expect(onGuardar).not.toHaveBeenCalled()

    await user.clear(run)
    await user.type(run, '12.345.678-5')
    expect(run).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByText('El dígito verificador del RUN no es válido.')).not.toBeInTheDocument()
  })
})
