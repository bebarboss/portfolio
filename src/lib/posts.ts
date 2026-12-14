import { projects } from '../data/content'
import { supabase } from './supabase'
import { isTiptapDoc, sectionsToDoc, emptyDoc } from './tiptap'
import type { Post, PostInput } from './types'

type Project = (typeof projects)[number]

const EPOCH = '1970-01-01T00:00:00.000Z'

/** The hard-coded project from content.ts in the Post shape (used as fallback). */
export function projectToPost(project: Project, index: number): Post {
  return {
    id: `local-${project.slug}`,
    slug: project.slug,
    code: project.code,
    title: project.name,
    blurb: project.blurb,
    cover_url: project.image,
    workflow_url: project.workflow,
    stack: [...project.stack],
    repo_url: project.href,
    demo_url: null,
    content: sectionsToDoc(project.sections),
    status: 'published',
    sort_order: index,
    published_at: EPOCH,
    created_at: EPOCH,
    updated_at: EPOCH,
  }
}

export const fallbackPosts: Post[] = projects.map(projectToPost)

export function fallbackPost(slug: string): Post | null {
  return fallbackPosts.find((p) => p.slug === slug) ?? null
}

/** Coerce a database row into a Post (content may be '{}' for a fresh row). */
export function normalizePost(row: Post): Post {
  return {
    ...row,
    stack: row.stack ?? [],
    content: isTiptapDoc(row.content) ? row.content : emptyDoc(),
  }
}

const LIST_COLUMNS =
  'id, slug, code, title, blurb, cover_url, workflow_url, stack, repo_url, demo_url, status, sort_order, published_at, created_at, updated_at'

/**
 * Published posts for the public site, ordered by sort_order.
 * Falls back to content.ts when Supabase is missing, fails, or has no published posts yet.
 */
export async function fetchPublishedPosts(limit?: number): Promise<Post[]> {
  const fallback = () => (limit ? fallbackPosts.slice(0, limit) : fallbackPosts)
  if (!supabase) return fallback()
  let query = supabase
    .from('posts')
    .select(LIST_COLUMNS)
    .eq('status', 'published')
    .order('sort_order', { ascending: true })
    .order('published_at', { ascending: false })
  if (limit) query = query.limit(limit)
  const { data, error } = await query
  if (error || !data || data.length === 0) {
    if (error) console.warn('[posts] falling back to content.ts:', error.message)
    return fallback()
  }
  return (data as Omit<Post, 'content'>[]).map((row) => normalizePost({ ...row, content: emptyDoc() }))
}

/**
 * One post by slug. With preview, drafts are included (RLS only returns them to admins).
 * Falls back to content.ts on error, or when the database has no published posts at all.
 */
export async function fetchPostBySlug(slug: string, preview = false): Promise<Post | null> {
  if (!supabase) return fallbackPost(slug)
  let query = supabase.from('posts').select('*').eq('slug', slug)
  if (!preview) query = query.eq('status', 'published')
  const { data, error } = await query.maybeSingle()
  if (error) {
    console.warn('[posts] falling back to content.ts:', error.message)
    return fallbackPost(slug)
  }
  if (data) return normalizePost(data as Post)
  // Not found: only fall back while the database is still empty (before migration).
  const { count, error: countError } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published')
  if (countError || !count) return fallbackPost(slug)
  return null
}

// ---------------------------------------------------------------------------
// Admin (no fallback: errors surface in the UI)
// ---------------------------------------------------------------------------

function db() {
  if (!supabase) throw new Error('Supabase ยังไม่ได้ตั้งค่า (ดู docs/SETUP.md)')
  return supabase
}

export async function fetchAllPosts(): Promise<Post[]> {
  const { data, error } = await db()
    .from('posts')
    .select(LIST_COLUMNS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as Omit<Post, 'content'>[]).map((row) => normalizePost({ ...row, content: emptyDoc() }))
}

export async function fetchPostById(id: string): Promise<Post> {
  const { data, error } = await db().from('posts').select('*').eq('id', id).single()
  if (error) throw error
  return normalizePost(data as Post)
}

export async function insertPost(input: Partial<PostInput> & { slug: string; title: string }): Promise<Post> {
  const { data, error } = await db().from('posts').insert(input).select('*').single()
  if (error) throw error
  return normalizePost(data as Post)
}

export async function updatePost(id: string, patch: Partial<PostInput>): Promise<Post> {
  const { data, error } = await db().from('posts').update(patch).eq('id', id).select('*').single()
  if (error) throw error
  return normalizePost(data as Post)
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await db().from('posts').delete().eq('id', id)
  if (error) throw error
}

export async function reorderPosts(ids: string[]): Promise<void> {
  const client = db()
  const results = await Promise.all(
    ids.map((id, index) => client.from('posts').update({ sort_order: index }).eq('id', id)),
  )
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}

/** True when another post already uses this slug. */
export async function isSlugTaken(slug: string, exceptId?: string): Promise<boolean> {
  let query = db().from('posts').select('id', { count: 'exact', head: true }).eq('slug', slug)
  if (exceptId) query = query.neq('id', exceptId)
  const { count, error } = await query
  if (error) throw error
  return (count ?? 0) > 0
}

export async function nextSortOrder(): Promise<number> {
  const { data, error } = await db()
    .from('posts')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
  if (error) throw error
  const top = (data as { sort_order: number }[])[0]
  return top ? top.sort_order + 1 : 0
}
