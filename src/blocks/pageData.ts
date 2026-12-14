import type { ComponentData, Data } from '@puckeditor/core'
import { topics } from '../data/content'
import { assetRef } from '../lib/assets'
import { config, type Blocks } from './puck.config'

export type PageData = Data<Blocks>

/** Pages that can be edited in /admin/pages/:slug. Others come in Phase 4. */
export const editablePages = ['home'] as const
export type EditableSlug = (typeof editablePages)[number]

export function isEditableSlug(slug: string | undefined): slug is EditableSlug {
  return (editablePages as readonly string[]).includes(slug ?? '')
}

/** The current home page as blocks: the hero plus one banner per topic. */
export function defaultHomeData(): PageData {
  const hero = config.components.Hero.defaultProps!
  return {
    root: { props: {} },
    content: [
      { type: 'Hero', props: { id: 'Hero-home', ...hero } },
      ...topics.map((t, i) => ({
        type: 'TopicBanner' as const,
        props: {
          id: `TopicBanner-${t.href.slice(1)}`,
          code: t.code,
          title: t.title,
          blurb: t.blurb,
          cta: t.cta,
          href: t.href,
          image: assetRef(`topic${t.href}`),
          tone: t.tone,
          flip: i % 2 === 1,
        },
      })),
    ],
  }
}

export const defaultPageData: Record<EditableSlug, () => PageData> = {
  home: defaultHomeData,
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Names of the slot fields of each block, e.g. Columns → col1, col2, col3. */
const slotFields: Record<string, string[]> = Object.fromEntries(
  Object.entries(config.components).map(([name, c]) => [
    name,
    Object.entries(c.fields ?? {})
      .filter(([, f]) => (f as { type?: string }).type === 'slot')
      .map(([key]) => key),
  ]),
)

function cleanContent(list: unknown): ComponentData[] {
  if (!Array.isArray(list)) return []
  const out: ComponentData[] = []
  for (const item of list) {
    if (!isRecord(item) || typeof item.type !== 'string' || !(item.type in config.components)) continue
    if (!isRecord(item.props) || typeof item.props.id !== 'string') continue
    const props: Record<string, unknown> = { ...item.props }
    for (const slot of slotFields[item.type] ?? []) props[slot] = cleanContent(props[slot])
    out.push({ type: item.type, props } as ComponentData)
  }
  return out
}

/**
 * Validate page data read from the database: anything that isn't Puck data
 * becomes null, and blocks this build doesn't know are dropped instead of
 * crashing the render.
 */
export function normalizePageData(value: unknown): PageData | null {
  if (!isRecord(value) || !Array.isArray(value.content)) return null
  const root = isRecord(value.root) ? value.root : {}
  return {
    root: { ...root, props: isRecord(root.props) ? root.props : {} },
    content: cleanContent(value.content),
  } as PageData
}
