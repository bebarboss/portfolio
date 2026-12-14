import { useState } from 'react'
import { emptyDoc, isTiptapDoc, type TiptapDoc } from '../../lib/tiptap'
import { uploadImage } from '../../lib/upload'
import TiptapEditor from '../editor/TiptapEditor'
import { usePageSlug } from './context'

type Props = {
  id: string
  label: string
  value: TiptapDoc | undefined
  onChange: (value: TiptapDoc) => void
}

/** Puck field: the post editor's Tiptap, in the sidebar. */
export default function RichTextInput({ id, label, value, onChange }: Props) {
  const slug = usePageSlug()
  const [error, setError] = useState<string | null>(null)
  // Tiptap takes its content once; Puck remounts the field for another block.
  const [initial] = useState(() => (isTiptapDoc(value) ? value : emptyDoc()))

  return (
    <div className="puck-field puck-field--richtext" id={id}>
      <span className="puck-field__label">{label}</span>
      <TiptapEditor
        content={initial}
        onChange={onChange}
        onUploadImage={(file) => uploadImage(file, `pages/${slug}`)}
        onError={setError}
      />
      {error && <span className="admin-field__error">{error}</span>}
    </div>
  )
}
