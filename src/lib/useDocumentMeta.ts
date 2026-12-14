import { useEffect } from 'react'

/** Set document.title and the meta description while mounted; restore on unmount. */
export function useDocumentMeta(title: string | null, description?: string | null) {
  useEffect(() => {
    if (!title) return
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const prevTitle = document.title
    const prevDescription = meta?.content
    document.title = title
    if (meta && description) meta.content = description
    return () => {
      document.title = prevTitle
      if (meta && prevDescription !== undefined) meta.content = prevDescription
    }
  }, [title, description])
}
