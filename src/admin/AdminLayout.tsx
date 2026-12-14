import { Link, NavLink, Outlet } from 'react-router-dom'
import { profile } from '../data/content'
import { useAuth } from '../lib/auth'

export default function AdminLayout() {
  const { email, signOut } = useAuth()

  return (
    <div className="admin">
      <aside className="admin__sidebar">
        <Link className="nav__brand admin__brand" to="/">
          <span className="nav__mark">N</span>
          {profile.monogram}
        </Link>
        <p className="admin__label">Admin</p>
        <nav className="admin__nav" aria-label="Admin">
          <NavLink to="/admin/posts">Posts</NavLink>
          <NavLink to="/admin/pages/home">Pages</NavLink>
        </nav>
        <div className="admin__account">
          <span className="admin__email">{email}</span>
          <button className="btn btn--ghost admin__signout" onClick={() => void signOut()}>
            ออกจากระบบ
          </button>
        </div>
      </aside>
      <div className="admin__main">
        <Outlet />
      </div>
    </div>
  )
}
