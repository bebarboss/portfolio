import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { buildMediaPath, fitWithin, uploadImage } from './upload'

describe('fitWithin', () => {
  it('scales the long edge down to 1920', () => {
    expect(fitWithin(3840, 2160)).toEqual({ width: 1920, height: 1080 })
    expect(fitWithin(1000, 4000)).toEqual({ width: 480, height: 1920 })
  })

  it('never upscales', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
  })
})

describe('buildMediaPath', () => {
  it('builds {prefix}/{timestamp}-{name}.webp with a safe name', () => {
    expect(buildMediaPath('posts/abc/', 'My Cover (1).PNG', 42)).toBe('posts/abc/42-my-cover-1.webp')
    expect(buildMediaPath('pages/home', 'รูป.jpg', 7)).toBe('pages/home/7-image.webp')
  })
})

function mockClient(result: { error: Error | null } = { error: null }) {
  const upload = vi.fn().mockResolvedValue(result)
  const getPublicUrl = vi.fn((path: string) => ({
    data: { publicUrl: `https://cdn.test/media/${path}` },
  }))
  const from = vi.fn(() => ({ upload, getPublicUrl }))
  const client = { storage: { from } } as unknown as SupabaseClient
  return { client, from, upload }
}

describe('uploadImage', () => {
  const png = new File([new Uint8Array([1, 2, 3])], 'shot.png', { type: 'image/png' })

  it('converts to WebP, uploads to the media bucket and returns the public URL', async () => {
    const { client, from, upload } = mockClient()
    const webp = new Blob(['webp'], { type: 'image/webp' })
    const convert = vi.fn().mockResolvedValue(webp)

    const url = await uploadImage(png, 'posts/p1', { client, convert, now: 100 })

    expect(convert).toHaveBeenCalledWith(png)
    expect(from).toHaveBeenCalledWith('media')
    expect(upload).toHaveBeenCalledWith(
      'posts/p1/100-shot.webp',
      webp,
      expect.objectContaining({ contentType: 'image/webp', upsert: false }),
    )
    expect(url).toBe('https://cdn.test/media/posts/p1/100-shot.webp')
  })

  it('uploads GIFs as-is', async () => {
    const { client, upload } = mockClient()
    const gif = new File(['g'], 'anim.gif', { type: 'image/gif' })
    const convert = vi.fn()
    await uploadImage(gif, 'pages/home', { client, convert, now: 1 })
    expect(convert).not.toHaveBeenCalled()
    expect(upload).toHaveBeenCalledWith('pages/home/1-anim.gif', gif, expect.objectContaining({ contentType: 'image/gif' }))
  })

  it('rejects non-images and surfaces storage errors', async () => {
    const { client } = mockClient({ error: new Error('denied') })
    const txt = new File(['x'], 'a.txt', { type: 'text/plain' })
    await expect(uploadImage(txt, 'posts/p1', { client })).rejects.toThrow('รูปภาพ')
    await expect(
      uploadImage(png, 'posts/p1', { client, convert: async (f) => f }),
    ).rejects.toThrow('denied')
  })

  it('fails clearly without Supabase', async () => {
    await expect(uploadImage(png, 'posts/p1', { client: null })).rejects.toThrow('Supabase')
  })
})
