import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ease } from '../components/motion'
import { useDocumentMeta } from '../lib/useDocumentMeta'
import '../styles/notfound.css'

/** 404 for unknown routes and missing projects (instead of redirecting home). */
export default function NotFound() {
  const reduce = useReducedMotion()
  const { pathname } = useLocation()
  useDocumentMeta('404 · NAVARIT')

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <main className="not-found">
      <header className="page-hero page-hero--valo not-found__hero">
        <div className="page-hero__grid" aria-hidden />
        <div className="page-hero__inner">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease }}
          >
            <p className="eyebrow">// Error 404</p>
            <h1 className="page-hero__title">Page not found</h1>
            <p className="page-hero__lead">
              ไม่พบหน้า <code className="not-found__path">{pathname}</code> อาจถูกย้ายหรือลบไปแล้ว
            </p>
            <div className="not-found__actions">
              <Link className="btn btn--primary" to="/">
                กลับหน้าแรก
              </Link>
              <Link className="btn btn--ghost" to="/projects">
                ดูโปรเจค
              </Link>
            </div>
          </motion.div>
        </div>
      </header>
    </main>
  )
}
