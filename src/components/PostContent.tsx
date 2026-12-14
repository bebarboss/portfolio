import type { ElementContent, Root } from 'hast'
import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { safeUrl } from '../lib/safeUrl'
import type { TiptapMark, TiptapNode } from '../lib/tiptap'
import '../styles/cms.css'

/**
 * Renders Tiptap JSON as React elements (no HTML strings, so nothing to sanitize).
 * Content is grouped into `.article__block` sections at each level-2 heading,
 * matching the original ProjectDetail markup.
 */
export default function PostContent({ doc }: { doc: TiptapNode }) {
  const blocks = groupBlocks(doc.content ?? [])
  return (
    <div className="article__body">
      {blocks.map((block, i) => (
        <section className="article__block" key={i}>
          {block.map((node, j) => renderNode(node, `${i}.${j}`))}
        </section>
      ))}
    </div>
  )
}

function groupBlocks(nodes: TiptapNode[]): TiptapNode[][] {
  const blocks: TiptapNode[][] = []
  for (const node of nodes) {
    const isH2 = node.type === 'heading' && Number(node.attrs?.level ?? 2) <= 2
    if (isH2 || blocks.length === 0) blocks.push([])
    blocks[blocks.length - 1].push(node)
  }
  // Drop a leading block that only holds an empty paragraph (fresh editor state).
  return blocks.filter((block) => block.some((n) => n.type !== 'paragraph' || (n.content?.length ?? 0) > 0))
}

const str = (v: unknown) => (typeof v === 'string' ? v : undefined)

function renderChildren(node: TiptapNode, key: string): ReactNode {
  return node.content?.map((child, i) => renderNode(child, `${key}.${i}`))
}

function renderNode(node: TiptapNode, key: string): ReactNode {
  switch (node.type) {
    case 'paragraph':
      return <p key={key}>{renderChildren(node, key)}</p>
    case 'heading': {
      const level = Number(node.attrs?.level ?? 2)
      return level <= 2 ? (
        <h2 className="article__heading" key={key}>
          {renderChildren(node, key)}
        </h2>
      ) : (
        <h3 className="article__heading article__heading--sub" key={key}>
          {renderChildren(node, key)}
        </h3>
      )
    }
    case 'text':
      return <Fragment key={key}>{applyMarks(node.text ?? '', node.marks ?? [])}</Fragment>
    case 'hardBreak':
      return <br key={key} />
    case 'bulletList':
      return (
        <ul className="article__list" key={key}>
          {renderChildren(node, key)}
        </ul>
      )
    case 'orderedList': {
      const start = Number(node.attrs?.start ?? 1)
      return (
        <ol className="article__list" start={start === 1 ? undefined : start} key={key}>
          {renderChildren(node, key)}
        </ol>
      )
    }
    case 'listItem':
      return <li key={key}>{renderChildren(node, key)}</li>
    case 'blockquote':
      return (
        <blockquote className="article__quote" key={key}>
          {renderChildren(node, key)}
        </blockquote>
      )
    case 'codeBlock': {
      const code = (node.content ?? []).map((c) => c.text ?? '').join('')
      return <CodeBlock key={key} code={code} language={str(node.attrs?.language) ?? null} />
    }
    case 'horizontalRule':
      return <hr className="article__rule" key={key} />
    case 'image': {
      const src = safeUrl(node.attrs?.src, false)
      if (!src) return null
      const alt = str(node.attrs?.alt) ?? ''
      const caption = str(node.attrs?.title)
      return (
        <figure className="article__figure" key={key}>
          <img src={src} alt={alt} loading="lazy" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      )
    }
    default:
      // Unknown block: render its children so text is never lost.
      return node.content ? <Fragment key={key}>{renderChildren(node, key)}</Fragment> : null
  }
}

function applyMarks(text: string, marks: TiptapMark[]): ReactNode {
  return marks.reduce<ReactNode>((inner, mark) => {
    switch (mark.type) {
      case 'bold':
        return <strong>{inner}</strong>
      case 'italic':
        return <em>{inner}</em>
      case 'strike':
        return <s>{inner}</s>
      case 'underline':
        return <u>{inner}</u>
      case 'code':
        return <code className="article__code">{inner}</code>
      case 'link': {
        const href = safeUrl(mark.attrs?.href)
        if (!href) return inner
        const external = /^https?:/i.test(href)
        return (
          <a
            className="article__link"
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer nofollow' : undefined}
          >
            {inner}
          </a>
        )
      }
      default:
        return inner
    }
  }, text)
}

function CodeBlock({ code, language }: { code: string; language: string | null }) {
  const [tree, setTree] = useState<Root | null>(null)

  useEffect(() => {
    let active = true
    import('./highlight')
      .then(({ highlight }) => {
        if (active) setTree(highlight(code, language))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [code, language])

  return (
    <pre className="article__pre" data-language={language ?? undefined}>
      <code className={`hljs${language ? ` language-${language}` : ''}`}>
        {tree ? renderHast(tree.children, 'h') : code}
      </code>
    </pre>
  )
}

function renderHast(nodes: (ElementContent | Root['children'][number])[], key: string): ReactNode {
  return nodes.map((node, i) => {
    const k = `${key}.${i}`
    if (node.type === 'text') return <Fragment key={k}>{node.value}</Fragment>
    if (node.type === 'element') {
      const cls = node.properties?.className
      const className = Array.isArray(cls) ? cls.join(' ') : typeof cls === 'string' ? cls : undefined
      return (
        <span key={k} className={className}>
          {renderHast(node.children, k)}
        </span>
      )
    }
    return null
  })
}
