import type { TiptapDoc } from './tiptap'

export type PostStatus = 'draft' | 'published'

/** A row of public.posts. */
export type Post = {
  id: string
  slug: string
  code: string | null
  title: string
  blurb: string | null
  cover_url: string | null
  workflow_url: string | null
  stack: string[]
  repo_url: string | null
  demo_url: string | null
  content: TiptapDoc
  status: PostStatus
  sort_order: number
  published_at: string | null
  created_at: string
  updated_at: string
}

/** Fields the editor writes. */
export type PostInput = Omit<Post, 'id' | 'created_at' | 'updated_at'>

/** A row of public.pages. */
export type PageRow<T = unknown> = {
  slug: string
  draft: T | null
  published: T | null
  updated_at: string
}
