import { beforeEach, describe, expect, it, vi } from 'vitest'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('./http.js', () => ({ http: { post } }))

import { http } from './http.js'
import { boostLevelApi } from './boostlevel.api.js'

describe('carga de imágenes de producto', () => {
  beforeEach(() => vi.clearAllMocks())

  it('envía el archivo como multipart al endpoint protegido del backend', async () => {
    const file = new File(['bytes'], 'producto.webp', { type: 'image/webp' })
    http.post.mockResolvedValue({ data: { url: 'https://project.supabase.co/storage/v1/object/public/bucket/productos/id.webp' } })

    const respuesta = await boostLevelApi.subirImagenProducto(file)

    expect(http.post).toHaveBeenCalledWith('/productos/imagenes', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    expect(http.post.mock.calls[0][1].get('archivo')).toBe(file)
    expect(respuesta.url).toContain('/storage/v1/object/public/')
  })
})
