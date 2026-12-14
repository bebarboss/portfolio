/**
 * Copy the hard-coded projects from src/data/content.ts into Supabase.
 *
 *   npx tsx scripts/migrate-projects.ts            # migrate
 *   npx tsx scripts/migrate-projects.ts --dry-run  # print what would be written
 *
 * Needs VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (read from .env.local / .env).
 * Upserts by slug, so it is safe to run again: images are stored at fixed paths and overwritten.
 */
import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync } from 'node:fs'
import { register } from 'node:module'
import { basename, extname } from 'node:path'
import { sectionsToDoc } from '../src/lib/tiptap.ts'

register('./image-loader.mjs', import.meta.url)

const dryRun = process.argv.includes('--dry-run')

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file)
}

const url = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!dryRun && (!url || !serviceKey)) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (put them in .env.local).')
  process.exit(1)
}

const { projects } = await import('../src/data/content.ts')

const contentTypes: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

const supabase = dryRun ? null : createClient(url!, serviceKey!, { auth: { persistSession: false } })

async function upload(localPath: string, storagePath: string): Promise<string> {
  if (!supabase) return `(dry-run) media/${storagePath}`
  const ext = extname(localPath).toLowerCase()
  const bucket = supabase.storage.from('media')
  const { error } = await bucket.upload(storagePath, readFileSync(localPath), {
    contentType: contentTypes[ext] ?? 'application/octet-stream',
    cacheControl: '31536000',
    upsert: true,
  })
  if (error) throw new Error(`upload ${storagePath}: ${error.message}`)
  return bucket.getPublicUrl(storagePath).data.publicUrl
}

let ok = 0
for (const [index, project] of projects.entries()) {
  const base = {
    slug: project.slug,
    code: project.code,
    title: project.name,
    blurb: project.blurb,
    stack: [...project.stack],
    repo_url: project.href,
    content: sectionsToDoc(project.sections),
    status: 'published' as const,
    sort_order: index,
  }

  if (!supabase) {
    console.log(`[dry-run] ${base.sort_order} ${base.slug}: ${project.sections.length} sections,`, {
      cover: project.image,
      workflow: project.workflow,
    })
    ok++
    continue
  }

  // 1) Upsert the row to get its id (keep published_at from an earlier run).
  const { data: existing } = await supabase
    .from('posts')
    .select('id, published_at')
    .eq('slug', base.slug)
    .maybeSingle()
  const { data: row, error } = await supabase
    .from('posts')
    .upsert(
      { ...base, published_at: existing?.published_at ?? new Date().toISOString() },
      { onConflict: 'slug' },
    )
    .select('id')
    .single()
  if (error || !row) throw new Error(`upsert ${base.slug}: ${error?.message}`)

  // 2) Upload images under posts/{id}/ at stable names, then store their URLs.
  const cover_url = await upload(project.image, `posts/${row.id}/cover-${basename(project.image)}`)
  const workflow_url = await upload(project.workflow, `posts/${row.id}/workflow-${basename(project.workflow)}`)
  const { error: updateError } = await supabase
    .from('posts')
    .update({ cover_url, workflow_url })
    .eq('id', row.id)
  if (updateError) throw new Error(`update ${base.slug}: ${updateError.message}`)

  console.log(`✓ ${base.code} ${base.slug}`)
  ok++
}

console.log(`${dryRun ? 'Checked' : 'Migrated'} ${ok}/${projects.length} projects.`)
