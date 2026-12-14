import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from './supabase'

export const MEDIA_BUCKET = 'media'
export const MAX_EDGE = 1920

/** Scale (w, h) so the long edge is at most `max`. Never upscales. */
export function fitWithin(width: number, height: number, max = MAX_EDGE) {
  const long = Math.max(width, height)
  if (long <= max) return { width, height }
  const scale = max / long
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** `{prefix}/{timestamp}-{safe-name}.webp`, e.g. `posts/<id>/1734160000000-cover.webp`. */
export function buildMediaPath(prefix: string, filename: string, now = Date.now()) {
  const base = filename.replace(/\.[^.]+$/, '')
  const safe =
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'image'
  return `${prefix.replace(/\/+$/, '')}/${now}-${safe}.webp`
}

/** Resize in the browser so the long edge is ≤ 1920px and re-encode as WebP. */
export async function toWebp(file: Blob, quality = 0.86): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = fitWithin(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not available')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('WebP encoding failed'))),
      'image/webp',
      quality,
    )
  })
}

type UploadDeps = {
  client?: SupabaseClient | null
  convert?: (file: Blob) => Promise<Blob>
  now?: number
}

/**
 * Resize → WebP → upload to the `media` bucket → public URL.
 * `prefix` is `posts/{post_id}` or `pages/{page_slug}`.
 */
export async function uploadImage(file: File, prefix: string, deps: UploadDeps = {}): Promise<string> {
  const client = deps.client === undefined ? supabase : deps.client
  if (!client) throw new Error('Supabase ยังไม่ได้ตั้งค่า (ดู docs/SETUP.md)')
  if (!file.type.startsWith('image/')) throw new Error('รองรับเฉพาะไฟล์รูปภาพ')

  // Animated GIFs and SVGs would lose their nature on a canvas: upload them as-is.
  const keep = file.type === 'image/gif' || file.type === 'image/svg+xml'
  const body = keep ? file : await (deps.convert ?? toWebp)(file)
  let path = buildMediaPath(prefix, file.name, deps.now)
  if (keep) path = path.replace(/\.webp$/, file.type === 'image/gif' ? '.gif' : '.svg')

  const bucket = client.storage.from(MEDIA_BUCKET)
  const { error } = await bucket.upload(path, body, {
    contentType: keep ? file.type : 'image/webp',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  return bucket.getPublicUrl(path).data.publicUrl
}
