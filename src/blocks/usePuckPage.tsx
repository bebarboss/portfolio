import { Render } from '@puckeditor/core/rsc'
import { Component, useMemo, type ComponentType, type ReactNode } from 'react'
import { usePublishedPage } from '../lib/queries'
import { normalizePageData } from './pageData'
import { config } from './puck.config'

class RenderBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Page layout failed to render; showing the built-in page instead.', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/**
 * Render the published Puck layout of `slug`, or `Fallback` (the original
 * hard-coded page) when nothing is published, Supabase is unavailable, or the
 * layout fails to render. Uses the editor-free Render from `@puckeditor/core/rsc`.
 */
export function usePuckPage(slug: string, Fallback: ComponentType, mainClassName?: string): ReactNode {
  const { data: raw, isPending, isError } = usePublishedPage(slug)
  const data = useMemo(() => (raw ? normalizePageData(raw) : null), [raw])

  // Brief blank frame while the first request is in flight (the hero is dark, so no flash of old content).
  if (isPending) return <main className={mainClassName} aria-busy="true" />
  if (isError || !data || data.content.length === 0) return <Fallback />

  return (
    <RenderBoundary fallback={<Fallback />}>
      <main className={mainClassName}>
        <Render config={config} data={data} />
      </main>
    </RenderBoundary>
  )
}
