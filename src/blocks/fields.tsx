import { lazy, Suspense } from 'react'
import type { CustomField } from '@puckeditor/core'
import type { TiptapDoc } from '../lib/tiptap'

// The field editors live in the admin chunk; the public site only ever sees these lazy stubs.
const ImagePicker = lazy(() => import('../admin/puck/ImagePicker'))
const RichTextInput = lazy(() => import('../admin/puck/RichTextInput'))

const loading = <p className="puck-field-loading">กำลังโหลด…</p>

/** Image: upload to Storage, paste a URL, or pick one of the site's built-in images. */
export function imageField(label: string): CustomField<string> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, field, id }) => (
      <Suspense fallback={loading}>
        <ImagePicker id={id} label={field.label ?? label} value={value} onChange={onChange} />
      </Suspense>
    ),
  }
}

/** Short rich text edited with the same Tiptap editor as posts. */
export function richTextField(label: string): CustomField<TiptapDoc> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, field, id }) => (
      <Suspense fallback={loading}>
        <RichTextInput id={id} label={field.label ?? label} value={value} onChange={onChange} />
      </Suspense>
    ),
  }
}
