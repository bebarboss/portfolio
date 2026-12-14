import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  open: boolean
  title: string
  children?: ReactNode
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** In-page confirm modal (the spec forbids window.confirm). */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'ยืนยัน',
  busy = false,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="admin-dialog"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onCancel()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel()
      }}
    >
      <div className="admin-dialog__body">
        <h2 className="admin-dialog__title">{title}</h2>
        {children}
        <div className="admin-dialog__actions">
          <button className="btn btn--ghost btn--sm" type="button" onClick={onCancel} disabled={busy}>
            ยกเลิก
          </button>
          <button className="btn btn--primary btn--sm" type="button" onClick={onConfirm} disabled={busy}>
            {busy ? 'กำลังทำ…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
