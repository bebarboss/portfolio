import { useEditorState, type Editor } from '@tiptap/react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { codeLanguages } from '../../components/highlight'

type Props = {
  editor: Editor
  onPickImages: (files: File[]) => void
}

export default function Toolbar({ editor, onPickImages }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      code: e.isActive('code'),
      link: e.isActive('link'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      codeBlock: e.isActive('codeBlock'),
      language: (e.getAttributes('codeBlock').language as string | undefined) ?? 'plaintext',
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  })

  const chain = () => editor.chain().focus()

  function openLink() {
    setLinkUrl((editor.getAttributes('link').href as string | undefined) ?? '')
    setLinkOpen(true)
  }

  function applyLink(event: FormEvent) {
    event.preventDefault()
    const url = linkUrl.trim()
    if (!url) chain().extendMarkRange('link').unsetLink().run()
    else chain().extendMarkRange('link').setLink({ href: url }).run()
    setLinkOpen(false)
  }

  function setLanguage(language: string) {
    if (state.codeBlock) chain().updateAttributes('codeBlock', { language }).run()
    else chain().setCodeBlock({ language }).run()
  }

  return (
    <div className="tt-toolbar" role="toolbar" aria-label="Formatting">
      <Btn label="Heading 2" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
        H2
      </Btn>
      <Btn label="Heading 3" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
        H3
      </Btn>
      <Sep />
      <Btn label="ตัวหนา" active={state.bold} onClick={() => chain().toggleBold().run()}>
        <strong>B</strong>
      </Btn>
      <Btn label="ตัวเอียง" active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <em>I</em>
      </Btn>
      <Btn label="Inline code" active={state.code} onClick={() => chain().toggleCode().run()}>
        {'</>'}
      </Btn>
      <Btn label="ลิงก์" active={state.link || linkOpen} onClick={openLink}>
        Link
      </Btn>
      <Sep />
      <Btn label="Bullet list" active={state.bullet} onClick={() => chain().toggleBulletList().run()}>
        • List
      </Btn>
      <Btn label="Ordered list" active={state.ordered} onClick={() => chain().toggleOrderedList().run()}>
        1. List
      </Btn>
      <Btn label="Blockquote" active={state.quote} onClick={() => chain().toggleBlockquote().run()}>
        “ ”
      </Btn>
      <Btn
        label="Code block"
        active={state.codeBlock}
        onClick={() => chain().toggleCodeBlock().run()}
      >
        {'{ }'}
      </Btn>
      <select
        className="tt-toolbar__select"
        aria-label="ภาษาของ code block"
        value={state.codeBlock ? state.language : ''}
        onChange={(e) => setLanguage(e.target.value)}
      >
        <option value="" disabled>
          ภาษา…
        </option>
        {codeLanguages.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>
      <Sep />
      <Btn label="แทรกรูป" onClick={() => fileRef.current?.click()}>
        รูป
      </Btn>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (files.length) onPickImages(files)
        }}
      />
      <Btn label="เส้นคั่น" onClick={() => chain().setHorizontalRule().run()}>
        —
      </Btn>
      <Sep />
      <Btn label="Undo" disabled={!state.canUndo} onClick={() => chain().undo().run()}>
        ↶
      </Btn>
      <Btn label="Redo" disabled={!state.canRedo} onClick={() => chain().redo().run()}>
        ↷
      </Btn>

      {linkOpen && (
        <form className="tt-toolbar__link" onSubmit={applyLink}>
          <input
            className="admin-input"
            type="url"
            placeholder="https://… (เว้นว่างเพื่อเอาลิงก์ออก)"
            value={linkUrl}
            autoFocus
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setLinkOpen(false)}
          />
          <button className="btn btn--primary btn--sm" type="submit">
            ตกลง
          </button>
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => setLinkOpen(false)}>
            ยกเลิก
          </button>
        </form>
      )}
    </div>
  )
}

function Btn({
  children,
  label,
  active = false,
  disabled = false,
  onClick,
}: {
  children: ReactNode
  label: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`tt-btn${active ? ' is-active' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <span className="tt-toolbar__sep" aria-hidden="true" />
}
