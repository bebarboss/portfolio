import { Puck, type Overrides } from '@puckeditor/core'
import '@puckeditor/core/no-external.css'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import {
  defaultPageData,
  isEditableSlug,
  normalizePageData,
  type EditableSlug,
  type PageData,
} from '../blocks/pageData'
import { config } from '../blocks/puck.config'
import { errorMessage } from '../lib/errors'
import { discardPageDraft, publishPage, savePageDraft } from '../lib/pages'
import { keys, usePageRow } from '../lib/queries'
import type { PageRow } from '../lib/types'
import ConfirmDialog from './ConfirmDialog'
import { PageSlugContext } from './puck/context'

const pageLabels: Record<EditableSlug, { title: string; path: string }> = {
  home: { title: 'Home', path: '/' },
}

// Our own bar holds Save draft / Publish / Discard, so Puck's built-in publish button goes.
const overrides: Partial<Overrides> = {
  headerActions: () => <></>,
}

export default function PageEditor() {
  const { slug } = useParams()
  if (!isEditableSlug(slug)) return <Navigate to="/admin/pages/home" replace />
  return <PageEditorLoader key={slug} slug={slug} />
}

function PageEditorLoader({ slug }: { slug: EditableSlug }) {
  const { data: row, isPending, error, refetch } = usePageRow(slug)

  if (isPending) {
    return (
      <section className="admin-page admin-page--bleed page-editor page-editor--status">
        <p className="admin-note">กำลังโหลดหน้า…</p>
      </section>
    )
  }
  if (error) {
    return (
      <section className="admin-page admin-page--bleed page-editor page-editor--status">
        <p className="admin-note admin-note--error">{errorMessage(error, 'โหลดหน้าไม่สำเร็จ')}</p>
        <button className="btn btn--ghost btn--sm" type="button" onClick={() => void refetch()}>
          ลองใหม่
        </button>
      </section>
    )
  }
  return <PageEditorReady slug={slug} initialRow={row} />
}

type Busy = 'save' | 'publish' | 'discard' | null
type Notice = { kind: 'ok' | 'error'; text: string } | null

/** What the editor opens with: the draft, else the published layout, else today's page. */
function startingData(slug: EditableSlug, row: PageRow | null): PageData {
  return (
    normalizePageData(row?.draft) ?? normalizePageData(row?.published) ?? defaultPageData[slug]()
  )
}

function PageEditorReady({ slug, initialRow }: { slug: EditableSlug; initialRow: PageRow | null }) {
  const queryClient = useQueryClient()
  const [row, setRow] = useState(initialRow)
  // Bumping this remounts Puck with fresh data (after Discard draft).
  const [session, setSession] = useState(0)
  const [initial, setInitial] = useState(() => startingData(slug, initialRow))
  const latest = useRef<PageData>(initial)
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initial))
  const [currentJson, setCurrentJson] = useState(savedJson)
  const [busy, setBusy] = useState<Busy>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const dirty = currentJson !== savedJson
  const hasDraft = row?.draft != null
  const label = pageLabels[slug]

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function remember(next: PageRow | null, data: PageData) {
    setRow(next)
    queryClient.setQueryData(keys.pageRow(slug), next)
    const json = JSON.stringify(data)
    setSavedJson(json)
    setCurrentJson(json)
  }

  async function run(kind: Exclude<Busy, null>, work: () => Promise<string>) {
    setBusy(kind)
    setNotice(null)
    try {
      setNotice({ kind: 'ok', text: await work() })
    } catch (err) {
      setNotice({ kind: 'error', text: errorMessage(err, 'ทำรายการไม่สำเร็จ') })
    } finally {
      setBusy(null)
    }
  }

  const saveDraft = () =>
    run('save', async () => {
      const data = latest.current
      remember(await savePageDraft(slug, data), data)
      return 'บันทึก draft แล้ว (หน้าเว็บจริงยังไม่เปลี่ยน)'
    })

  const publish = () =>
    run('publish', async () => {
      const data = latest.current
      remember(await publishPage(slug, data), data)
      await queryClient.invalidateQueries({ queryKey: keys.publishedPage(slug) })
      return 'Publish แล้ว หน้าเว็บจริงอัปเดตแล้ว'
    })

  const discard = () =>
    run('discard', async () => {
      const next = hasDraft ? await discardPageDraft(slug) : row
      const data = startingData(slug, next)
      latest.current = data
      remember(next, data)
      setInitial(data)
      setSession((n) => n + 1)
      setConfirmDiscard(false)
      return next?.published ? 'ทิ้ง draft แล้ว กลับไปเป็นเวอร์ชันที่ publish อยู่' : 'ทิ้ง draft แล้ว'
    })

  const status = dirty
    ? { text: 'ยังไม่บันทึก', cls: '' }
    : hasDraft
      ? { text: 'Draft (ยังไม่ publish)', cls: '' }
      : row?.published
        ? { text: 'Published', cls: ' badge--published' }
        : { text: 'ยังไม่เคย publish', cls: '' }

  return (
    <section className="admin-page admin-page--bleed page-editor">
      <header className="page-editor__bar">
        <div className="page-editor__title">
          <p className="admin__label">Page</p>
          <h1>{label.title}</h1>
          <span className={`badge${status.cls}`}>{status.text}</span>
        </div>
        {notice && (
          <p
            className={`page-editor__notice${notice.kind === 'error' ? ' is-error' : ''}`}
            role={notice.kind === 'error' ? 'alert' : 'status'}
          >
            {notice.text}
          </p>
        )}
        <div className="page-editor__actions">
          <Link className="btn btn--ghost btn--sm" to={label.path} target="_blank">
            ดูหน้าเว็บ
          </Link>
          <button
            className="btn btn--ghost btn--sm"
            type="button"
            disabled={busy !== null || (!hasDraft && !dirty)}
            onClick={() => setConfirmDiscard(true)}
          >
            Discard draft
          </button>
          <button
            className="btn btn--ghost btn--sm"
            type="button"
            disabled={busy !== null}
            onClick={() => void saveDraft()}
          >
            {busy === 'save' ? 'กำลังบันทึก…' : 'Save draft'}
          </button>
          <button
            className="btn btn--primary btn--sm"
            type="button"
            disabled={busy !== null}
            onClick={() => void publish()}
          >
            {busy === 'publish' ? 'กำลัง publish…' : 'Publish'}
          </button>
        </div>
      </header>

      <div className="page-editor__puck">
        <PageSlugContext.Provider value={slug}>
          <Puck
            key={session}
            config={config}
            data={initial}
            overrides={overrides}
            headerTitle={label.title}
            headerPath={label.path}
            iframe={{ enabled: true, syncHostStyles: true, waitForStyles: true }}
            height="100%"
            onChange={(data) => {
              latest.current = data as PageData
              setCurrentJson(JSON.stringify(data))
            }}
          />
        </PageSlugContext.Provider>
      </div>

      <ConfirmDialog
        open={confirmDiscard}
        title="ทิ้ง draft?"
        confirmLabel="ทิ้ง draft"
        busy={busy === 'discard'}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => void discard()}
      >
        <p className="admin-dialog__text">
          {row?.published
            ? 'การแก้ไขที่ยังไม่ publish จะหายไป และ editor จะกลับไปเป็นเวอร์ชันที่ publish อยู่'
            : 'การแก้ไขที่ยังไม่ publish จะหายไป และ editor จะกลับไปเป็นหน้าเริ่มต้น'}
        </p>
      </ConfirmDialog>
    </section>
  )
}
