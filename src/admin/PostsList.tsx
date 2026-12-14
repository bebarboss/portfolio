import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { deletePost, reorderPosts } from '../lib/posts'
import { keys, useAllPosts } from '../lib/queries'
import type { Post, PostStatus } from '../lib/types'
import ConfirmDialog from './ConfirmDialog'

type Filter = 'all' | PostStatus

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
]

const dateFormat = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' })

export default function PostsList() {
  const queryClient = useQueryClient()
  const { data: posts, error, isPending } = useAllPosts()
  const [filter, setFilter] = useState<Filter>('all')
  const [order, setOrder] = useState<string[] | null>(null)
  const [toDelete, setToDelete] = useState<Post | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const reorder = useMutation({
    mutationFn: reorderPosts,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.posts })
      setOrder(null)
    },
  })

  const remove = useMutation({
    mutationFn: (post: Post) => deletePost(post.id),
    onSuccess: async () => {
      setToDelete(null)
      await queryClient.invalidateQueries({ queryKey: keys.posts })
    },
  })

  const byId = new Map((posts ?? []).map((p) => [p.id, p]))
  const ordered = order
    ? order.map((id) => byId.get(id)).filter((p): p is Post => Boolean(p))
    : (posts ?? [])
  const visible = filter === 'all' ? ordered : ordered.filter((p) => p.status === filter)
  // Reordering a filtered subset would be ambiguous, so drag only in "all".
  const sortable = filter === 'all'

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const ids = ordered.map((p) => p.id)
    const next = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    setOrder(next)
    reorder.mutate(next)
  }

  return (
    <section className="admin-page">
      <header className="admin-page__head">
        <h1 className="admin-page__title">Posts</h1>
        <Link className="btn btn--primary btn--sm" to="/admin/posts/new">
          + โพสต์ใหม่
        </Link>
      </header>

      <div className="admin-tabs" role="tablist" aria-label="กรองตามสถานะ">
        {filters.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={filter === f.value}
            className={`admin-tabs__tab${filter === f.value ? ' is-active' : ''}`}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
            <span className="admin-tabs__count">
              {f.value === 'all'
                ? (posts?.length ?? 0)
                : (posts?.filter((p) => p.status === f.value).length ?? 0)}
            </span>
          </button>
        ))}
        {reorder.isPending && <span className="admin-tabs__status">กำลังบันทึกลำดับ…</span>}
      </div>

      {error && <p className="admin-note admin-note--error">{error.message}</p>}
      {reorder.error && <p className="admin-note admin-note--error">{reorder.error.message}</p>}
      {isPending && <p className="admin-note">กำลังโหลด…</p>}
      {posts && visible.length === 0 && <p className="admin-note">ยังไม่มีโพสต์</p>}

      {visible.length > 0 && (
        <div className="post-table" role="table" aria-label="Posts">
          <div className="post-table__row post-table__row--head" role="row">
            <span role="columnheader" aria-label="ลาก" />
            <span role="columnheader">Cover</span>
            <span role="columnheader">Code</span>
            <span role="columnheader">Title</span>
            <span role="columnheader">Status</span>
            <span role="columnheader">Updated</span>
            <span role="columnheader" aria-label="Actions" />
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={visible.map((p) => p.id)} strategy={verticalListSortingStrategy}>
              {visible.map((post) => (
                <Row key={post.id} post={post} sortable={sortable} onDelete={() => setToDelete(post)} />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="ลบโพสต์นี้?"
        confirmLabel="ลบ"
        busy={remove.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      >
        <p className="admin-dialog__text">
          “{toDelete?.title}” จะถูกลบถาวร ย้อนกลับไม่ได้
        </p>
        {remove.error && <p className="admin-note admin-note--error">{remove.error.message}</p>}
      </ConfirmDialog>
    </section>
  )
}

function Row({ post, sortable, onDelete }: { post: Post; sortable: boolean; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: post.id,
    disabled: !sortable,
  })

  return (
    <div
      ref={setNodeRef}
      role="row"
      className={`post-table__row${isDragging ? ' is-dragging' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <span role="cell">
        {sortable && (
          <button className="post-table__handle" aria-label={`ลากเพื่อย้าย ${post.title}`} {...attributes} {...listeners}>
            ⋮⋮
          </button>
        )}
      </span>
      <span role="cell" className="post-table__cover">
        {post.cover_url ? <img src={post.cover_url} alt="" loading="lazy" /> : <span />}
      </span>
      <span role="cell" className="post-table__code">
        {post.code ?? '—'}
      </span>
      <span role="cell" className="post-table__title">
        <Link to={`/admin/posts/${post.id}`}>{post.title}</Link>
        <small>/{post.slug}</small>
      </span>
      <span role="cell">
        <span className={`badge badge--${post.status}`}>{post.status}</span>
      </span>
      <span role="cell" className="post-table__date">
        {dateFormat.format(new Date(post.updated_at))}
      </span>
      <span role="cell" className="post-table__actions">
        <Link className="btn btn--ghost btn--sm" to={`/admin/posts/${post.id}`}>
          แก้ไข
        </Link>
        <button className="btn btn--ghost btn--sm post-table__delete" onClick={onDelete}>
          ลบ
        </button>
      </span>
    </div>
  )
}
