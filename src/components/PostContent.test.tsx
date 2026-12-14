import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { sectionsToDoc } from '../lib/tiptap'

vi.mock('../styles/cms.css', () => ({}))
const { default: PostContent } = await import('./PostContent')
const { safeUrl } = await import('../lib/safeUrl')

describe('PostContent', () => {
  it('renders migrated sections with the original article markup', () => {
    const html = renderToStaticMarkup(
      <PostContent doc={sectionsToDoc([{ title: 'Problem', paragraphs: ['One', 'Two'] }])} />,
    )
    expect(html).toBe(
      '<div class="article__body"><section class="article__block">' +
        '<h2 class="article__heading">Problem</h2><p>One</p><p>Two</p></section></div>',
    )
  })

  it('drops unsafe link and image URLs', () => {
    const html = renderToStaticMarkup(
      <PostContent
        doc={{
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'x', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] },
              ],
            },
            { type: 'image', attrs: { src: 'javascript:alert(1)' } },
          ],
        }}
      />,
    )
    expect(html).not.toContain('javascript')
    expect(html).not.toContain('<img')
  })

  it('allows http(s), mailto and relative URLs only', () => {
    expect(safeUrl('https://a.b')).toBe('https://a.b')
    expect(safeUrl('/projects/x')).toBe('/projects/x')
    expect(safeUrl('mailto:a@b.c')).toBe('mailto:a@b.c')
    expect(safeUrl('mailto:a@b.c', false)).toBeUndefined()
    expect(safeUrl('//evil.com')).toBeUndefined()
    expect(safeUrl('data:text/html,x')).toBeUndefined()
  })
})
