import { describe, expect, it } from 'vitest'
import { isTiptapDoc, sectionsToDoc } from './tiptap'

describe('sectionsToDoc', () => {
  it('makes one h2 per section followed by one paragraph per paragraph', () => {
    const doc = sectionsToDoc([
      { title: 'Problem', paragraphs: ['A', 'B'] },
      { title: 'Result', paragraphs: ['C'] },
    ])
    expect(doc).toEqual({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Problem' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'A' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'B' }] },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Result' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'C' }] },
      ],
    })
  })

  it('emits no empty text nodes (ProseMirror rejects them)', () => {
    const doc = sectionsToDoc([{ title: '', paragraphs: [''] }])
    expect(doc.content).toEqual([
      { type: 'heading', attrs: { level: 2 }, content: [] },
      { type: 'paragraph', content: [] },
    ])
  })

  it('returns an empty doc for no sections', () => {
    expect(sectionsToDoc([])).toEqual({ type: 'doc', content: [] })
    expect(isTiptapDoc(sectionsToDoc([]))).toBe(true)
  })
})

describe('isTiptapDoc', () => {
  it('rejects the column default {}', () => {
    expect(isTiptapDoc({})).toBe(false)
    expect(isTiptapDoc(null)).toBe(false)
  })
})
