import { Link } from 'react-router-dom'
import { editablePages, pagePaths, pageTitles } from '../blocks/pageData'
import { errorMessage } from '../lib/errors'
import { usePageRows } from '../lib/queries'
import type { PageRow } from '../lib/types'

const dateFormat = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' })

function status(row: PageRow | undefined) {
  if (row?.draft != null) return { text: 'Draft', cls: 'badge' }
  if (row?.published != null) return { text: 'Published', cls: 'badge badge--published' }
  return { text: 'หน้าเดิม', cls: 'badge' }
}

/** The pages that can be laid out with blocks. */
export default function PagesList() {
  const { data: rows, error } = usePageRows()
  const bySlug = new Map((rows ?? []).map((r) => [r.slug, r]))

  return (
    <section className="admin-page">
      <header className="admin-page__head">
        <h1 className="admin-page__title">Pages</h1>
      </header>
      {error && <p className="admin-note admin-note--error">{errorMessage(error, 'โหลดสถานะหน้าไม่สำเร็จ')}</p>}
      <ul className="page-list">
        {editablePages.map((slug) => {
          const row = bySlug.get(slug)
          const s = status(row)
          return (
            <li key={slug} className="page-list__item">
              <Link className="page-list__title" to={`/admin/pages/${slug}`}>
                {pageTitles[slug]}
              </Link>
              <span className="page-list__path">{pagePaths[slug]}</span>
              <span className={s.cls}>{s.text}</span>
              <span className="page-list__date">{row ? dateFormat.format(new Date(row.updated_at)) : '—'}</span>
              <Link className="btn btn--ghost btn--sm" to={`/admin/pages/${slug}`}>
                แก้ไข
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="admin-note">
        “หน้าเดิม” = ยังไม่เคย publish หน้าเว็บใช้หน้าที่เขียนไว้ในโค้ด · “Draft” = มีการแก้ที่ยังไม่ publish
      </p>
    </section>
  )
}
