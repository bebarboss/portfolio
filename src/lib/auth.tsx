import type { Session } from '@supabase/supabase-js'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { adminEmail, supabase } from './supabase'

type AuthState = {
  session: Session | null
  email: string | null
  /** True while the first session lookup is in flight. */
  loading: boolean
  /** UX check against VITE_ADMIN_EMAIL. The real gate is RLS in the database. */
  isAdmin: boolean
  configured: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(supabase !== null)

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthState>(() => {
    const email = session?.user.email?.toLowerCase() ?? null
    return {
      session,
      email,
      loading,
      // An empty VITE_ADMIN_EMAIL lets any signed-in user through the UI; RLS still decides.
      isAdmin: email !== null && (adminEmail === '' || email === adminEmail),
      configured: supabase !== null,
      signOut: async () => {
        await supabase?.auth.signOut()
      },
    }
  }, [session, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { loading, session, isAdmin, email, signOut } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="admin-gate">กำลังตรวจสอบสิทธิ์…</div>
  }
  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  if (!isAdmin) {
    return (
      <div className="admin-gate">
        <p className="admin-gate__title">ไม่มีสิทธิ์</p>
        <p>บัญชี {email} ไม่ใช่แอดมินของเว็บนี้</p>
        <button className="btn btn--ghost" onClick={() => void signOut()}>
          ออกจากระบบ
        </button>
      </div>
    )
  }
  return <>{children}</>
}
