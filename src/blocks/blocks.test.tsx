import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../styles/cms.css', () => ({}))
vi.mock('../styles/blocks.css', () => ({}))
const { Render } = await import('@puckeditor/core/rsc')
const { config } = await import('./puck.config')
const { defaultHomeData, defaultPageData, normalizePageData } = await import('./pageData')
const { ClassicHome } = await import('../pages/Home')
const { ClassicAbout } = await import('../pages/About')
const { ClassicSkills } = await import('../pages/Skills')
const { ClassicContact } = await import('../pages/Contact')

function wrap(node: ReactNode) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{node}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('page blocks', () => {
  it('renders the default home layout exactly like the original home page', () => {
    const blocks = wrap(
      <main className="home">
        <Render config={config} data={defaultHomeData()} />
      </main>,
    )
    expect(blocks).toBe(wrap(<ClassicHome />))
    expect(blocks.match(/class="topic-banner /g)).toHaveLength(6)
  })

  it.each([
    ['about', ClassicAbout],
    ['skills', ClassicSkills],
    ['contact', ClassicContact],
  ] as const)('renders the default %s layout exactly like the original page', (slug, Classic) => {
    const blocks = wrap(
      <main>
        <Render config={config} data={defaultPageData[slug]()} />
      </main>,
    )
    expect(blocks).toBe(wrap(<Classic />))
    expect(blocks).toContain('page-hero')
  })

  it('keeps valid data and drops unknown blocks, including inside slots', () => {
    const data = normalizePageData({
      root: { props: { title: 'x' } },
      content: [
        { type: 'Spacer', props: { id: 's1', size: 'lg' } },
        { type: 'Nope', props: { id: 'n1' } },
        { type: 'Spacer', props: {} },
        {
          type: 'Columns',
          props: {
            id: 'c1',
            columns: 2,
            gap: 'md',
            col1: [{ type: 'Button', props: { id: 'b1', label: 'Go', href: '/', variant: 'primary', align: 'left' } }, { type: 'Evil', props: { id: 'e1' } }],
            col2: 'not a list',
            col3: [],
          },
        },
      ],
    })
    expect(data?.content.map((c) => c.type)).toEqual(['Spacer', 'Columns'])
    const columns = data!.content[1].props as { col1: unknown[]; col2: unknown[] }
    expect(columns.col1).toHaveLength(1)
    expect(columns.col2).toEqual([])
  })

  it('rejects data that is not a Puck document', () => {
    expect(normalizePageData(null)).toBeNull()
    expect(normalizePageData({ content: 'x' })).toBeNull()
    expect(normalizePageData([1, 2])).toBeNull()
  })

  it('renders nested blocks in columns and refuses unsafe links', () => {
    const html = wrap(
      <Render
        config={config}
        data={{
          root: { props: {} },
          content: [
            {
              type: 'Columns',
              props: {
                id: 'c1',
                columns: 2,
                gap: 'md',
                col1: [{ type: 'Button', props: { id: 'b1', label: 'Bad', href: 'javascript:alert(1)', variant: 'ghost', align: 'left' } }],
                col2: [{ type: 'Spacer', props: { id: 's1', size: 'sm' } }],
                col3: [],
              },
            },
          ],
        }}
      />,
    )
    expect(html).toContain('block-columns--2')
    expect(html).toContain('block-spacer--sm')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('<span class="btn btn--ghost">Bad</span>')
  })
})
