import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { insertPost, isSlugTaken, nextSortOrder, updatePost } from '../lib/posts'
import { keys, useAdminPost } from '../lib/queries'
import { isValidSlug, slugify } from '../lib/slug'
import { emptyDoc, type TiptapDoc } from '../lib/tiptap'
import type { Post, PostStatus } from '../lib/types'
import { uploadImage } from '../lib/upload'
import TiptapEditor from './editor/TiptapEditor'
import ImageField from './ImageField'
import TagInput from './TagInput'
import { errorMessage } from '../lib/errors'

const AUTOSAVE_MS = 3000

type Form = {
  title: string
  slug: string
  code: string
  blurb: string
  stack: string[]
  repo_url: string
  demo_url: string
  cover_url: string | null
  workflow_url: string | null
  content: TiptapDoc
}

type SaveState =
  | { kind: 'clean' }
  | { kind: 'dirty' }
  | { kind: 'saving' }
  | { kind: 'saved'; at: Date }
  | { kind: 'error'; message: string }

const toForm = (post: Post | null): Form => ({
  title: post?.title ?? '',
  slug: post?.slug ?? '',
  code: post?.code ?? '',
  blurb: post?.blurb ?? '',
  stack: post?.stack ?? [],
  repo_url: post?.repo_url ?? '',
  demo_url: post?.demo_url ?? '',
  cover_url: post?.cover_url ?? null,
  workflow_url: post?.workflow_url ?? null,
  content: post?.content ?? emptyDoc(),
})

const nullable = (s: string) => (s.trim() ? s.trim() : null)

const toPatch = (f: Form) => ({
  title: f.title.trim(),
  slug: f.slug.trim(),
  code: nullable(f.code),
  blurb: nullable(f.blurb),
  stack: f.stack,
  repo_url: nullable(f.repo_url),
  demo_url: nullable(f.demo_url),
  cover_url: f.cover_url,
  workflow_url: f.workflow_url,
  content: f.content,
})

/** /admin/posts/new and /admin/posts/:id share this route so creating a post doesn't remount the form. */
export default function PostEditor() {
  const { id = 'new' } = useParams()
  const isNew = id === 'new'
  // A post created in this editor keeps its form instance when the URL switches to its id.
  const [createdId, setCreatedId] = useState<string | null>(null)
  const ownsForm = isNew || id === createdId
  const { data: post, error, isPending } = useAdminPost(ownsForm ? undefined : id)

  if (!ownsForm && error) {
    return (
      <section className="admin-page">
        <p className="admin-note admin-note--error">{error.message}</p>
        <Link className="btn btn--ghost btn--sm" to="/admin/posts">
          ← กลับรายการโพสต์
        </Link>
      </section>
    )
  }
  if (!ownsForm && isPending) {
    return <p className="admin-note">กำลังโหลด…</p>
  }

  return (
    <EditorForm
      key={ownsForm ? 'new' : id}
      initial={ownsForm ? null : (post ?? null)}
      onCreated={setCreatedId}
    />
  )
}

function EditorForm({ initial, onCreated }: { initial: Post | null; onCreated: (id: string) => void }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [form, setForm] = useState<Form>(() => toForm(initial))
  const [postId, setPostId] = useState<string | null>(initial?.id ?? null)
  const [status, setStatus] = useState<PostStatus>(initial?.status ?? 'draft')
  const [slugTouched, setSlugTouched] = useState(Boolean(initial))
  const [save, setSave] = useState<SaveState>({ kind: 'clean' })
  const [slugError, setSlugError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Refs give the async save loop the latest values without re-subscribing.
  const formRef = useRef(form)
  const idRef = useRef(postId)
  const publishedAtRef = useRef<string | null>(initial?.published_at ?? null)
  const versionRef = useRef(0)
  const savedVersionRef = useRef(0)
  const inFlightRef = useRef<Promise<string | null> | null>(null)

  useEffect(() => {
    formRef.current = form
  }, [form])

  const update = useCallback(<K extends keyof Form>(key: K, value: Form[K]) => {
    versionRef.current += 1
    setForm((prev) => ({ ...prev, [key]: value }))
    setSave({ kind: 'dirty' })
  }, [])

  function setTitle(title: string) {
    update('title', title)
    if (!slugTouched) update('slug', slugify(title))
  }

  /** Persist the form. Resolves to the post id, or null when it can't be saved yet. */
  const persist = useCallback(async (): Promise<string | null> => {
    if (inFlightRef.current) await inFlightRef.current
    const version = versionRef.current
    const current = formRef.current
    const patch = toPatch(current)

    if (!patch.title) {
      setSave({ kind: 'error', message: 'ใส่ชื่อโพสต์ก่อนจึงจะบันทึกได้' })
      return null
    }
    if (!isValidSlug(patch.slug)) {
      setSlugError('slug ใช้ได้เฉพาะตัวอักษร ตัวเลข และ - เท่านั้น')
      setSave({ kind: 'error', message: 'slug ไม่ถูกต้อง' })
      return null
    }

    const run = (async () => {
      setSave({ kind: 'saving' })
      try {
        if (await isSlugTaken(patch.slug, idRef.current ?? undefined)) {
          setSlugError('slug นี้ถูกใช้แล้ว')
          setSave({ kind: 'error', message: 'slug ซ้ำกับโพสต์อื่น' })
          return null
        }
        setSlugError(null)
        let saved: Post
        if (idRef.current) {
          saved = await updatePost(idRef.current, patch)
        } else {
          saved = await insertPost({ ...patch, status: 'draft', sort_order: await nextSortOrder() })
          idRef.current = saved.id
          setPostId(saved.id)
          onCreated(saved.id)
          navigate(`/admin/posts/${saved.id}`, { replace: true })
        }
        savedVersionRef.current = version
        queryClient.setQueryData(keys.postById(saved.id), saved)
        void queryClient.invalidateQueries({ queryKey: keys.posts, exact: false })
        setSave(
          versionRef.current === version ? { kind: 'saved', at: new Date() } : { kind: 'dirty' },
        )
        return saved.id
      } catch (err) {
        setSave({ kind: 'error', message: errorMessage(err, 'บันทึกไม่สำเร็จ') })
        return null
      }
    })()
    inFlightRef.current = run
    try {
      return await run
    } finally {
      inFlightRef.current = null
    }
  }, [navigate, onCreated, queryClient])

  // Autosave 3 s after the last change.
  useEffect(() => {
    if (save.kind !== 'dirty') return
    const timer = window.setTimeout(() => void persist(), AUTOSAVE_MS)
    return () => window.clearTimeout(timer)
  }, [form, save.kind, persist])

  // Warn before leaving with unsaved edits; flush on in-app navigation.
  const persistRef = useRef(persist)
  useEffect(() => {
    persistRef.current = persist
  }, [persist])
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (versionRef.current !== savedVersionRef.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      // Flush edits to an existing post. A never-saved new post is not created on the way out.
      if (idRef.current && versionRef.current !== savedVersionRef.current) {
        void persistRef.current()
      }
    }
  }, [])

  async function ensureId(): Promise<string> {
    const id = idRef.current && versionRef.current === savedVersionRef.current ? idRef.current : await persist()
    if (!id) throw new Error('บันทึกโพสต์ก่อน (ต้องมีชื่อและ slug ที่ถูกต้อง)')
    return id
  }

  const uploadForPost = async (file: File) => uploadImage(file, `posts/${await ensureId()}`)

  async function setPublished(next: PostStatus) {
    setBusy(true)
    try {
      const id = await ensureId()
      const patch: Partial<Post> = { status: next }
      if (next === 'published' && !publishedAtRef.current) {
        patch.published_at = new Date().toISOString()
      }
      const saved = await updatePost(id, patch)
      publishedAtRef.current = saved.published_at
      setStatus(saved.status)
      queryClient.setQueryData(keys.postById(saved.id), saved)
      await queryClient.invalidateQueries({ queryKey: keys.posts })
    } catch (err) {
      setSave({ kind: 'error', message: errorMessage(err, 'ไม่สำเร็จ') })
    } finally {
      setBusy(false)
    }
  }

  async function openPreview() {
    // Open the tab synchronously so pop-up blockers allow it, then point it at the saved post.
    const tab = window.open('about:blank', '_blank')
    try {
      await ensureId()
      if (tab) tab.location.href = `/projects/${formRef.current.slug.trim()}?preview=1`
    } catch (err) {
      tab?.close()
      setSave({ kind: 'error', message: errorMessage(err, 'เปิด preview ไม่ได้') })
    }
  }

  return (
    <section className="admin-page post-editor">
      <header className="admin-page__head post-editor__head">
        <div className="post-editor__heading">
          <Link className="article__back" to="/admin/posts">
            ← Posts
          </Link>
          <h1 className="admin-page__title">{postId ? 'แก้ไขโพสต์' : 'โพสต์ใหม่'}</h1>
        </div>
        <div className="post-editor__actions">
          <SaveBadge state={save} />
          <span className={`badge badge--${status}`}>{status}</span>
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => void openPreview()}>
            Preview
          </button>
          {status === 'published' ? (
            <button
              className="btn btn--ghost btn--sm"
              type="button"
              disabled={busy}
              onClick={() => void setPublished('draft')}
            >
              Unpublish
            </button>
          ) : (
            <button
              className="btn btn--primary btn--sm"
              type="button"
              disabled={busy}
              onClick={() => void setPublished('published')}
            >
              Publish
            </button>
          )}
        </div>
      </header>

      <div className="post-editor__grid">
        <form className="post-editor__meta" onSubmit={(e) => e.preventDefault()}>
          <label className="admin-field">
            <span>Title</span>
            <input value={form.title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="admin-field">
            <span>Slug</span>
            <input
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlugError(null)
                update('slug', e.target.value)
              }}
              onBlur={() => {
                const clean = slugify(form.slug)
                if (clean && clean !== form.slug) update('slug', clean)
              }}
            />
            <span className="admin-field__hint">/projects/{form.slug || '…'}</span>
            {slugError && <span className="admin-field__error">{slugError}</span>}
          </label>
          <label className="admin-field">
            <span>Code</span>
            <input value={form.code} placeholder="เช่น 08" onChange={(e) => update('code', e.target.value)} />
          </label>
          <label className="admin-field">
            <span>Blurb</span>
            <textarea value={form.blurb} onChange={(e) => update('blurb', e.target.value)} />
          </label>
          <div className="admin-field">
            <span>Stack</span>
            <TagInput
              value={form.stack}
              placeholder="พิมพ์แล้วกด Enter"
              onChange={(tags) => update('stack', tags)}
            />
          </div>
          <label className="admin-field">
            <span>Repo URL</span>
            <input
              type="url"
              value={form.repo_url}
              placeholder="https://github.com/…"
              onChange={(e) => update('repo_url', e.target.value)}
            />
          </label>
          <label className="admin-field">
            <span>Demo URL</span>
            <input
              type="url"
              value={form.demo_url}
              placeholder="https://…"
              onChange={(e) => update('demo_url', e.target.value)}
            />
          </label>
          <ImageField
            label="Cover"
            value={form.cover_url}
            upload={uploadForPost}
            onChange={(url) => update('cover_url', url)}
          />
          <ImageField
            label="Workflow image"
            value={form.workflow_url}
            upload={uploadForPost}
            onChange={(url) => update('workflow_url', url)}
          />
        </form>

        <div className="post-editor__body">
          <TiptapEditor
            content={form.content}
            onChange={(doc) => update('content', doc)}
            onUploadImage={uploadForPost}
            onError={(message) => setSave({ kind: 'error', message })}
          />
        </div>
      </div>
    </section>
  )
}

const timeFormat = new Intl.DateTimeFormat('th-TH', { timeStyle: 'short' })

function SaveBadge({ state }: { state: SaveState }) {
  switch (state.kind) {
    case 'clean':
      return null
    case 'dirty':
      return <span className="save-state">ยังไม่บันทึก</span>
    case 'saving':
      return <span className="save-state">กำลังบันทึก…</span>
    case 'saved':
      return <span className="save-state is-ok">บันทึกแล้ว {timeFormat.format(state.at)}</span>
    case 'error':
      return <span className="save-state is-error">{state.message}</span>
  }
}
