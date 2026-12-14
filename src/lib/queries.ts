import { useQuery } from '@tanstack/react-query'
import {
  fallbackPost,
  fallbackPosts,
  fetchAllPosts,
  fetchPostById,
  fetchPostBySlug,
  fetchPublishedPosts,
} from './posts'
import { fetchPageRow, fetchPageRows, fetchPublishedPage } from './pages'
import { supabase } from './supabase'

export const keys = {
  posts: ['posts'] as const,
  published: (limit?: number) => ['posts', 'published', limit ?? 'all'] as const,
  postBySlug: (slug: string, preview: boolean) => ['posts', 'slug', slug, preview] as const,
  allPosts: ['posts', 'admin'] as const,
  postById: (id: string) => ['posts', 'id', id] as const,
  page: (slug: string) => ['pages', slug] as const,
  publishedPage: (slug: string) => ['pages', slug, 'published'] as const,
  pageRow: (slug: string) => ['pages', slug, 'admin'] as const,
  pageRows: ['pages', 'admin'] as const,
}

/** Without Supabase the fallback is known up front, so there is no loading state at all. */
const offline = supabase === null

export function usePublishedPosts(limit?: number) {
  return useQuery({
    queryKey: keys.published(limit),
    queryFn: () => fetchPublishedPosts(limit),
    initialData: offline ? (limit ? fallbackPosts.slice(0, limit) : fallbackPosts) : undefined,
  })
}

export function usePost(slug: string, preview = false) {
  return useQuery({
    queryKey: keys.postBySlug(slug, preview),
    queryFn: () => fetchPostBySlug(slug, preview),
    initialData: offline ? fallbackPost(slug) : undefined,
  })
}

export function useAllPosts() {
  return useQuery({ queryKey: keys.allPosts, queryFn: fetchAllPosts })
}

export function useAdminPost(id: string | undefined) {
  return useQuery({
    queryKey: keys.postById(id ?? 'new'),
    queryFn: () => fetchPostById(id!),
    enabled: Boolean(id),
    // The editor owns the form state after the first load; don't refetch underneath it.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}

/** Published Puck data of a page (raw JSON; validate before rendering). */
export function usePublishedPage(slug: string) {
  return useQuery({
    queryKey: keys.publishedPage(slug),
    queryFn: () => fetchPublishedPage(slug),
    initialData: offline ? null : undefined,
  })
}

export function usePageRow(slug: string) {
  return useQuery({
    queryKey: keys.pageRow(slug),
    queryFn: () => fetchPageRow(slug),
    // Puck owns the editing state once loaded; don't refetch underneath it.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}

export function usePageRows() {
  return useQuery({ queryKey: keys.pageRows, queryFn: fetchPageRows })
}
