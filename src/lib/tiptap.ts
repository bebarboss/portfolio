/** Minimal Tiptap/ProseMirror JSON types, shared by the editor, the renderer and the migration script. */

export type TiptapMark = {
  type: string
  attrs?: Record<string, unknown>
}

export type TiptapNode = {
  type: string
  attrs?: Record<string, unknown>
  content?: TiptapNode[]
  marks?: TiptapMark[]
  text?: string
}

export type TiptapDoc = TiptapNode & { type: 'doc'; content: TiptapNode[] }

export type LegacySection = { title: string; paragraphs: string[] }

export const emptyDoc = (): TiptapDoc => ({ type: 'doc', content: [{ type: 'paragraph' }] })

const textNode = (text: string): TiptapNode[] => (text ? [{ type: 'text', text }] : [])

/** Each section becomes one level-2 heading followed by one paragraph per paragraph. */
export function sectionsToDoc(sections: LegacySection[]): TiptapDoc {
  const content: TiptapNode[] = []
  for (const section of sections) {
    content.push({ type: 'heading', attrs: { level: 2 }, content: textNode(section.title) })
    for (const paragraph of section.paragraphs) {
      content.push({ type: 'paragraph', content: textNode(paragraph) })
    }
  }
  return { type: 'doc', content }
}

export function isTiptapDoc(value: unknown): value is TiptapDoc {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'doc' &&
    Array.isArray((value as { content?: unknown }).content)
  )
}
