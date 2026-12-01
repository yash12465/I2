'use client'

import { Briefcase, Check, ShieldCheck, Sparkles, Target, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type React from 'react'
import { Suspense, useEffect, useState } from 'react'
import { RippleButton } from '@/components/ui/RippleButton'
import { clearDemoRoleCookie, setDemoRoleCookie } from '@/lib/demo-role'
import { getErrorMessage } from '@/lib/error-message'
import { appRoleHomePath, isAccountSuspended, isAppRole } from '@/lib/supabase/auth-policy'
import { createClient } from '@/lib/supabase/client'

type RoleId = 'candidate' | 'interviewer' | 'admin'

const ROLE_STORAGE_KEY = 'interviewsetu-login-role'

const roles = [
  {
    id: 'candidate' as const,
    title: 'Candidate',
    subtitle: 'Taker · practise and book',
    name: 'Aarav Kumar',
    email: 'aarav@example.com',
    pass: 'candidate2026',
    icon: Target,
    desc: 'AI mocks, answer lab, academy, and mentor bookings.',
    target: '/app/candidate',
    accent: 'brand',
  },
  {
    id: 'interviewer' as const,
    title: 'Interviewer',
    subtitle: 'Giver · host sessions',
    name: 'Riya Mehta',
    email: 'riya.mehta@example.com',
    pass: 'interviewer2026',
    icon: Briefcase,
    desc: 'Availability, live interview room, scorecards, and earnings.',
    target: '/app/interviewer',
    accent: 'success',
  },
  {
    id: 'admin' as const,
    title: 'Admin',
    subtitle: 'Watcher · run the platform',
    name: 'Super Admin',
    email: 'admin@interviewsetu.demo',
    pass: 'demopassword',
    icon: ShieldCheck,
    desc: 'Verification, bookings, support, and AI diagnostics.',
    target: '/staff',
    accent: 'brand',
  },
]

function LoginForm() {
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirectTo') || ''
  const authNotice = searchParams.get('error')
  const isDemoMode = process.env.NODE_ENV === 'development'

  const [email, setEmail] = useState(isDemoMode ? roles[0].email : '')
  const [password, setPassword] = useState(isDemoMode ? roles[0].pass : '')
  const [showPassword, setShowPassword] = useState(false)
  const [rolePreset, setRolePreset] = useState<RoleId>('candidate')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    // Visiting login intentionally: drop any leftover demo session so the three
    // role cards (Candidate / Interviewer / Admin) stay visible and selectable.
    clearDemoRoleCookie()
    if (authNotice === 'profile-unavailable') {
      setError(
        'Your account profile is not ready yet. Please try again shortly or contact support.',
      )
    } else if (authNotice === 'account-suspended') {
      setError('This account is suspended. Contact support if you believe this is a mistake.')
    }
    if (isDemoMode) {
      try {
        const saved = localStorage.getItem(ROLE_STORAGE_KEY) as RoleId | null
        if (saved === 'candidate' || saved === 'interviewer' || saved === 'admin') {
          const role = roles.find((item) => item.id === saved)
          if (role) {
            setRolePreset(role.id)
            setEmail(role.email)
            setPassword(role.pass)
          }
        }
      } catch {
        // Selection still works without storage.
      }
    }
  }, [authNotice, isDemoMode])

  const current = roles.find((role) => role.id === rolePreset) || roles[0]

  const selectRole = (id: RoleId) => {
    const role = roles.find((item) => item.id === id)
    if (!role) return
    setRolePreset(id)
    setEmail(role.email)
    setPassword(role.pass)
    setError(null)
    setUnconfirmedEmail(null)
    setFlash(true)
    window.setTimeout(() => setFlash(false), 450)
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, id)
    } catch {
      // Ignore private-mode storage failures.
    }
  }

  const resolveTarget = (userRole: string, defaultTarget?: string) => {
    if (redirectTo) {
      try {
        const target = new URL(redirectTo, window.location.origin)
        if (target.origin === window.location.origin) {
          return `${target.pathname}${target.search}${target.hash}`
        }
      } catch {
        // Ignore malformed redirect targets and use the role's default page.
      }
    }
    if (defaultTarget) return defaultTarget
    return isAppRole(userRole) ? appRoleHomePath(userRole) : '/login?error=profile-unavailable'
  }

  const navigateAfterLogin = (userRole: string, defaultTarget?: string) => {
    const target = resolveTarget(userRole, defaultTarget)
    // Hard navigation so the middleware always sees the demo-role cookie.
    window.location.assign(target)
  }

  const enterAsRole = (id: RoleId) => {
    if (!isDemoMode) return
    const role = roles.find((item) => item.id === id)
    if (!role) return
    selectRole(id)
    setDemoRoleCookie(id)
    navigateAfterLogin(id, role.target)
  }

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setUnconfirmedEmail(null)

    if (!email.trim()) {
      setError('Please provide your email address.')
      return
    }
    if (!password) {
      setError('Please provide your password.')
      return
    }

    const demo = isDemoMode
      ? roles.find((role) => role.email === email.trim() && role.pass === password)
      : undefined
    if (demo) {
      enterAsRole(demo.id)
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (signInError) {
        if (signInError.message.toLowerCase().includes('email not confirmed')) {
          setUnconfirmedEmail(email.trim())
          throw new Error(
            'Your email address has not been confirmed yet. Please verify it to sign in.',
          )
        }
        throw signInError
      }

      if (!data.user) throw new Error('Unable to verify your signed-in account. Please try again.')
      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .select('role, status')
        .eq('id', data.user.id)
        .maybeSingle()
      if (profileError) {
        console.error('Unable to load the signed-in user profile.', profileError.code)
        throw new Error('Unable to verify your account profile. Please try again shortly.')
      }
      if (!profileData || !isAppRole(profileData.role)) {
        throw new Error('Your account profile is not ready yet. Please try again shortly.')
      }
      if (isAccountSuspended(profileData.status)) {
        throw new Error(
          'This account is suspended. Contact support if you believe this is a mistake.',
        )
      }
      try {
        localStorage.setItem(ROLE_STORAGE_KEY, profileData.role)
      } catch {
        // Ignore storage failures.
      }
      window.location.assign(resolveTarget(profileData.role))
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-shell min-h-screen bg-surface-soft flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="login-glow" aria-hidden="true" />
      <div className="sm:mx-auto sm:w-full sm:max-w-3xl text-center relative">
        <Link href="/" className="logo inline-flex justify-center" aria-label="InterviewSetu home">
          <span className="logo-mark">
            <i />
            <i />
            <i />
          </span>
          <strong className="text-2xl text-ink font-extrabold">
            Interview<span>Setu</span>
          </strong>
        </Link>
        <span className="eyebrow mt-4 mb-2 inline-flex items-center gap-1.5">
          <Sparkles size={12} /> {isDemoMode ? 'Choose who you are · then enter' : 'Welcome back'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
          Sign in to your InterviewSetu workspace
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-muted max-w-lg mx-auto">
          {isDemoMode
            ? 'Pick a demo role or sign in with your account.'
            : 'Sign in with your InterviewSetu account.'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-3xl relative">
        {isDemoMode && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
            {roles.map((role) => {
              const selected = rolePreset === role.id
              return (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectRole(role.id)}
                  className={`login-role-card text-left rounded-2xl border p-4 transition-all duration-200 ${
                    selected
                      ? 'border-brand bg-brand-soft/60 ring-2 ring-brand shadow-md scale-[1.01]'
                      : 'border-border bg-surface hover:border-border-strong hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <role.icon size={22} className="text-brand-strong" />
                    {selected ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-inverse">
                        <Check size={12} /> Selected
                      </span>
                    ) : (
                      <span className="text-xs font-bold uppercase tracking-wider text-subtle">
                        {role.id}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-ink">{role.title}</h3>
                  <p className="text-xs text-brand-strong font-semibold mt-0.5">{role.subtitle}</p>
                  <p className="text-xs text-muted mt-2 leading-snug">{role.desc}</p>
                  <div className="mt-4 pt-3 border-t border-border/60">
                    <strong className="text-xs block text-ink">{role.name}</strong>
                    <span className="text-xs text-subtle font-mono break-all">{role.email}</span>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        <div
          className={`bg-surface py-8 px-6 shadow-lg rounded-3xl border border-border/80 sm:px-10 transition-shadow duration-300 ${
            flash ? 'ring-2 ring-brand shadow-xl' : ''
          }`}
        >
          {isDemoMode && (
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-border-soft">
              <div className="flex items-center gap-3">
                <current.icon size={24} className="text-brand-strong" />
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-strong block">
                    Active role
                  </span>
                  <h4 className="text-sm font-bold text-ink m-0">
                    {current.title} · {current.subtitle}
                  </h4>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <RippleButton variant="secondary" size="sm" onClick={() => enterAsRole(current.id)}>
                  Enter as {current.title}
                </RippleButton>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-danger-soft border border-danger-border text-xs text-danger flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <TriangleAlert size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
              {unconfirmedEmail && (
                <Link
                  href={`/verify-email?email=${encodeURIComponent(unconfirmedEmail)}`}
                  className="inline-block text-xs font-bold text-brand-strong underline"
                >
                  Enter verification code or resend email →
                </Link>
              )}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleLogin}>
            <div>
              <label htmlFor="login-email-address" className="block text-xs font-bold text-body">
                Email address
              </label>
              <input
                id="login-email-address"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-border text-sm focus:border-brand focus:outline-none bg-surface-soft/50"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-body">
                Password
              </label>
              <div className="mt-1 relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-border text-sm focus:border-brand focus:outline-none bg-surface-soft/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 text-xs text-subtle hover:text-body font-medium"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-body">
                <input type="checkbox" defaultChecked className="rounded" />
                Remember me on this browser
              </label>
              <Link
                href="/forgot-password"
                className="text-brand-strong font-semibold hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <RippleButton type="submit" variant="primary" size="md" fullWidth disabled={loading}>
              {loading ? 'Signing in…' : isDemoMode ? `Sign in as ${current.title}` : 'Sign in'}
            </RippleButton>
          </form>

          {isDemoMode && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Link
                href="/interview/practice-interview?role=candidate"
                className="rounded-xl border border-border px-3 py-2.5 text-xs font-semibold text-center hover:bg-brand-soft/40"
              >
                Test candidate video room
              </Link>
              <Link
                href="/interview/practice-interview?role=interviewer"
                className="rounded-xl border border-border px-3 py-2.5 text-xs font-semibold text-center hover:bg-success-soft/40"
              >
                Test interviewer video room
              </Link>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-border-soft grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-center">
            <Link
              href="/register"
              className="p-2.5 rounded-xl border border-border hover:bg-brand-soft/30 font-semibold"
            >
              Register as Candidate
            </Link>
            <Link
              href="/register"
              className="p-2.5 rounded-xl border border-border hover:bg-success-soft/30 font-semibold"
            >
              Register as Interviewer
            </Link>
          </div>

          <div className="mt-5 flex items-center justify-between text-xs text-subtle">
            <Link href="/" className="hover:text-body">
              ← Homepage
            </Link>
            <Link href="/staff" className="hover:text-brand-strong font-medium">
              Staff portal →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted">
          Loading sign in...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
