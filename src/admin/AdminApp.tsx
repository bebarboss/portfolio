import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, RequireAdmin } from '../lib/auth'
import '../styles/cms.css'
import '../styles/admin.css'
import AdminLayout from './AdminLayout'
import Login from './Login'
import PageEditor from './PageEditor'
import PagesList from './PagesList'
import PostEditor from './PostEditor'
import PostsList from './PostsList'

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    const title = document.title
    document.title = 'Admin · NAVARIT'
    return () => {
      meta.remove()
      document.title = title
    }
  }, [])
}

export default function AdminApp() {
  useNoIndex()
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<Navigate to="posts" replace />} />
          <Route path="posts" element={<PostsList />} />
          {/* "new" and ids share one route so creating a post keeps the editor mounted */}
          <Route path="posts/:id" element={<PostEditor />} />
          <Route path="pages" element={<PagesList />} />
          <Route path="pages/:slug" element={<PageEditor />} />
          <Route path="*" element={<Navigate to="posts" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
