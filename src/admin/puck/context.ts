import { createContext, useContext } from 'react'

/** Slug of the page open in the Puck editor; uploads go under `pages/{slug}/`. */
export const PageSlugContext = createContext('page')

export function usePageSlug() {
  return useContext(PageSlugContext)
}
