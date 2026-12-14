import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { adminEmail, supabase } from '../lib/supabase'

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'sent'; email: string }
  | { kind: 'error'; message: string }

export default function Login() {
  const { session, isAdmin, loading } = useAuth()
  const [email, setEmail] = useState(adminEmail)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  if (!loading && session && isAdmin) {
    return <Navigate to="/admin" replace />
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setStatus({ kind: 'sending' })
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/admin`,
        shouldCreateUser: true,
      },
    })
    setStatus(
      error
        ? { kind: 'error', message: error.message }
        : { kind: 'sent', email: email.trim() },
    )
  }

  return (
    <main className="admin-login">
      <form className="admin-login__card" onSubmit={submit}>
        <p className="eyebrow">// Admin</p>
        <h1 className="admin-login__title">เข้าสู่ระบบ</h1>

        {!supabase ? (
          <p className="admin-note admin-note--error">
            ยังไม่ได้ตั้งค่า Supabase: ใส่ VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY ใน
            .env.local (ดู docs/SETUP.md)
          </p>
        ) : status.kind === 'sent' ? (
          <p className="admin-note">
            ส่งลิงก์เข้าสู่ระบบไปที่ <strong>{status.email}</strong> แล้ว เปิดอีเมลแล้วกดลิงก์ได้เลย
          </p>
        ) : (
          <>
            <label className="admin-field">
              <span>อีเมล</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button
              className="btn btn--primary"
              type="submit"
              disabled={status.kind === 'sending'}
            >
              {status.kind === 'sending' ? 'กำลังส่ง…' : 'ส่ง Magic Link'}
            </button>
            {status.kind === 'error' && (
              <p className="admin-note admin-note--error">{status.message}</p>
            )}
          </>
        )}
      </form>
    </main>
  )
}
