import { requireSupabase, supabase } from './supabase'
import type { PageRow } from './types'

/** Published layout of a page for the public site; null when there is none. */
export async function fetchPublishedPage(slug: string): Promise<unknown> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('pages')
    .select('published')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data?.published ?? null
}

/** Admin: the whole row (draft and published). */
export async function fetchPageRow(slug: string): Promise<PageRow | null> {
  const { data, error } = await requireSupabase()
    .from('pages')
    .select('slug, draft, published, updated_at')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return (data as PageRow | null) ?? null
}

/** Write the draft only; `published` is left as it is. */
export async function savePageDraft(slug: string, draft: unknown): Promise<PageRow> {
  const { data, error } = await requireSupabase()
    .from('pages')
    .upsert({ slug, draft }, { onConflict: 'slug' })
    .select('slug, draft, published, updated_at')
    .single()
  if (error) throw error
  return data as PageRow
}

/** Make `data` the live page and clear the draft (they are now the same). */
export async function publishPage(slug: string, data: unknown): Promise<PageRow> {
  const { data: row, error } = await requireSupabase()
    .from('pages')
    .upsert({ slug, published: data, draft: null }, { onConflict: 'slug' })
    .select('slug, draft, published, updated_at')
    .single()
  if (error) throw error
  return row as PageRow
}

/** Throw the draft away; the editor goes back to the published layout. */
export async function discardPageDraft(slug: string): Promise<PageRow | null> {
  const { data, error } = await requireSupabase()
    .from('pages')
    .update({ draft: null })
    .eq('slug', slug)
    .select('slug, draft, published, updated_at')
    .maybeSingle()
  if (error) throw error
  return (data as PageRow | null) ?? null
}

/** Admin: every page row (for the pages list). */
export async function fetchPageRows(): Promise<PageRow[]> {
  const { data, error } = await requireSupabase()
    .from('pages')
    .select('slug, draft, published, updated_at')
  if (error) throw error
  return (data as PageRow[]) ?? []
}
