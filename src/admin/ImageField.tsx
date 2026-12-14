import { useRef, useState, type ReactNode } from 'react'
import { errorMessage } from '../lib/errors'

type Props = {
  label: string
  value: string | null
  onChange: (url: string | null) => void
  /** Upload and resolve to the public URL. */
  upload: (file: File) => Promise<string>
  /** URL to show when `value` isn't directly loadable (e.g. an `asset:` reference). */
  preview?: string
  /** Extra controls under the buttons. */
  children?: ReactNode
}

/** Image picker with preview: upload a file, paste a URL, or clear. */
export default function ImageField({ label, value, onChange, upload, preview, children }: Props) {
  const shown = preview ?? value
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function pick(file: File) {
    setBusy(true)
    setError(null)
    try {
      onChange(await upload(file))
    } catch (err) {
      setError(errorMessage(err, 'อัปโหลดไม่สำเร็จ'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-field image-field">
      <span>{label}</span>
      <div
        className={`image-field__preview${shown ? '' : ' is-empty'}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const file = e.dataTransfer.files[0]
          if (file) void pick(file)
        }}
      >
        {shown ? <img src={shown} alt="" /> : <em>ลากรูปมาวาง หรือกดอัปโหลด</em>}
        {busy && <div className="image-field__busy">กำลังอัปโหลด…</div>}
      </div>
      <div className="image-field__actions">
        <button
          className="btn btn--ghost btn--sm"
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          อัปโหลด
        </button>
        {value && (
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => onChange(null)}>
            เอาออก
          </button>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void pick(file)
        }}
      />
      {children}
      {error && <span className="admin-field__error">{error}</span>}
    </div>
  )
}
