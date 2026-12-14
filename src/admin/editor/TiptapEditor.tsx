import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useRef } from 'react'
import { lowlight } from '../../components/highlight'
import type { TiptapDoc } from '../../lib/tiptap'
import Toolbar from './Toolbar'
import { errorMessage } from '../../lib/errors'

type Props = {
  content: TiptapDoc
  onChange: (doc: TiptapDoc) => void
  /** Upload an image file and resolve to its public URL. */
  onUploadImage: (file: File) => Promise<string>
  onError?: (message: string) => void
}

const imageFiles = (list: FileList | null | undefined) =>
  Array.from(list ?? []).filter((f) => f.type.startsWith('image/'))

export default function TiptapEditor({ content, onChange, onUploadImage, onError }: Props) {
  // editorProps are bound once; keep the latest callbacks in refs.
  const uploadRef = useRef(onUploadImage)
  const changeRef = useRef(onChange)
  const errorRef = useRef(onError)
  const editorRef = useRef<Editor | null>(null)
  useEffect(() => {
    uploadRef.current = onUploadImage
    changeRef.current = onChange
    errorRef.current = onError
  })

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          protocols: ['http', 'https', 'mailto'],
          HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
        },
      }),
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: 'plaintext' }),
      Image.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder: 'เขียนเรื่องราวของผลงาน…' }),
    ],
    content,
    editorProps: {
      attributes: { class: 'article__prose tiptap-editor__content' },
      handleDrop(view, event, _slice, moved) {
        const files = imageFiles(event.dataTransfer?.files)
        if (moved || files.length === 0) return false
        event.preventDefault()
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
        void insertImages(files, at)
        return true
      },
      handlePaste(_view, event) {
        const files = imageFiles(event.clipboardData?.files)
        if (files.length === 0) return false
        event.preventDefault()
        void insertImages(files)
        return true
      },
    },
    onUpdate({ editor: ed }) {
      changeRef.current(ed.getJSON() as TiptapDoc)
    },
  })

  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  async function insertImages(files: File[], at?: number) {
    const editor = editorRef.current
    if (!editor) return
    for (const file of files) {
      try {
        const src = await uploadRef.current(file)
        const chain = editor.chain().focus()
        const next =
          at !== undefined
            ? chain.insertContentAt(at, { type: 'image', attrs: { src, alt: '' } })
            : chain.setImage({ src, alt: '' })
        next.run()
      } catch (err) {
        errorRef.current?.(errorMessage(err, 'อัปโหลดรูปไม่สำเร็จ'))
      }
    }
  }

  if (!editor) return null

  return (
    <div className="tiptap-editor">
      <Toolbar editor={editor} onPickImages={(files) => void insertImages(files)} />
      <EditorContent editor={editor} />
    </div>
  )
}
