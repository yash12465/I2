import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'
import { DEMO_ROLE_COOKIE } from '@/lib/demo-role'
import { supabaseEnv } from './env'
import { isAccountSuspended, isAppRole, isUnpersistedApiMutation } from './auth-policy'

function isPublicApiRequest(path: string, method: string): boolean {
  if (method !== 'GET') return false
  if (path === '/api/v1/questions/saved') return false

  return (
    path === '/api/v1/health' ||
    /^\/api\/v1\/(tracks|questions|learning\/lessons)$/.test(path) ||
    /^\/api\/v1\/(tracks|questions|learning\/lessons)\/[^/]+$/.test(path) ||
    path === '/api/v1/mentors' ||
    /^\/api\/v1\/mentors\/[^/]+$/.test(path) ||
    /^\/api\/v1\/mentors\/[^/]+\/(availability|slots|reviews)$/.test(path)
  )
}

function isAdminApiRequest(path: string): boolean {
  return (
    path.startsWith('/api/v1/admin/') ||
    path.startsWith('/api/v1/ai/admin/') ||
    path === '/api/v1/payments/queue' ||
    path === '/api/v1/payments/settings' ||
    /^\/api\/v1\/payments\/[^/]+\/(verify|reject)$/.test(path) ||
    /^\/api\/v1\/reviews\/[^/]+\/moderate$/.test(path)
  )
}

export async function updateSession(request: NextRequest) {
  const { url, anonKey } = supabaseEnv()
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        supabaseResponse = NextResponse.next({
          request,
        })
        for (const { name, value, options } of cookiesToSet)
          supabaseResponse.cookies.set(name, value, options)
      },
    },
  })

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError) {
    console.error('Unable to verify the request session.', authError.code)
  }

  const path = request.nextUrl.pathname
  const isApiRequest = path.startsWith('/api/v1/')
  const isPublicApi = isPublicApiRequest(path, request.method)
  const demoRoleValue =
    process.env.NODE_ENV === 'development'
      ? request.cookies.get(DEMO_ROLE_COOKIE)?.value
      : undefined
  const demoRole = isAppRole(demoRoleValue) ? demoRoleValue : undefined
  const demoUser = demoRole ? { id: 'demo', role: demoRole } : null
  const hasUser = Boolean(user || demoUser)

  // Protected and Auth path rules
  const isProtectedPath = path.startsWith('/app') || path.startsWith('/staff')
  const isAuthPage = path === '/login' || path === '/register' || path === '/forgot-password'

  if (isApiRequest && !isPublicApi && !hasUser) {
    return NextResponse.json(
      { success: false, error: 'Authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  if (isApiRequest && isAdminApiRequest(path)) {
    let role = demoRole
    if (user) {
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('role, status')
        .eq('id', user.id)
        .maybeSingle()

      if (profileError) {
        console.error('Unable to verify API permissions.', profileError.code)
        return NextResponse.json(
          { success: false, error: 'Unable to verify permissions. Please try again.' },
          { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
        )
      }
      if (isAccountSuspended(profile?.status)) {
        return NextResponse.json(
          { success: false, error: 'This account is suspended.' },
          { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
        )
      }
      role = isAppRole(profile?.role) ? profile.role : undefined
    }
    if (role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Administrator permission required.' },
        { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
  }

  if (
    isApiRequest &&
    process.env.NODE_ENV === 'production' &&
    isUnpersistedApiMutation(request.method, path)
  ) {
    return NextResponse.json(
      {
        success: false,
        error: 'This operation is unavailable until durable application storage is configured.',
      },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  if (isApiRequest && !isPublicApi && user) {
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('role, status')
      .eq('id', user.id)
      .maybeSingle()
    if (profileError) {
      console.error('Unable to verify API account status.', profileError.code)
      return NextResponse.json(
        { success: false, error: 'Unable to verify account permissions. Please try again.' },
        { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (!profile || !isAppRole(profile.role)) {
      return NextResponse.json(
        { success: false, error: 'An active application profile is required.' },
        { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (isAccountSuspended(profile?.status)) {
      return NextResponse.json(
        { success: false, error: 'This account is suspended.' },
        { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
  }

  // Unauthenticated users trying to access protected paths
  if (!hasUser && isProtectedPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirectTo', path)
    return NextResponse.redirect(url)
  }

  // Real sessions skip login/register. Development demo roles do not.
  if (user && isAuthPage) {
    const switchAccount = request.nextUrl.searchParams.get('switch') === '1'
    const showAuthNotice = ['profile-unavailable', 'account-suspended'].includes(
      request.nextUrl.searchParams.get('error') || '',
    )
    if (!switchAccount && !showAuthNotice) {
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('role, status')
        .eq('id', user.id)
        .maybeSingle()
      if (profileError) {
        console.error('Unable to verify login redirect permissions.', profileError.code)
        return NextResponse.redirect(new URL('/login?error=profile-unavailable', request.url))
      }
      if (isAccountSuspended(profile?.status)) {
        return NextResponse.redirect(new URL('/login?error=account-suspended', request.url))
      }
      if (!profile || !isAppRole(profile.role)) {
        return NextResponse.redirect(new URL('/login?error=profile-unavailable', request.url))
      }
      const role = profile.role
      const url = request.nextUrl.clone()
      if (role === 'admin') {
        url.pathname = '/staff'
      } else if (role === 'interviewer') {
        url.pathname = '/app/interviewer'
      } else {
        url.pathname = '/app/candidate'
      }
      url.search = ''
      return NextResponse.redirect(url)
    }
  }

  // Role-based isolation for protected routes.
  if (hasUser && isProtectedPath) {
    let role = demoRole
    if (user) {
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('role, status')
        .eq('id', user.id)
        .maybeSingle()
      if (profileError) {
        console.error('Unable to verify protected route permissions.', profileError.code)
        return NextResponse.redirect(new URL('/login?error=profile-unavailable', request.url))
      }
      if (isAccountSuspended(profile?.status)) {
        return NextResponse.redirect(new URL('/login?error=account-suspended', request.url))
      }
      if (!profile || !isAppRole(profile.role)) {
        return NextResponse.redirect(new URL('/login?error=profile-unavailable', request.url))
      }
      role = profile.role
    }

    // Non-admins cannot access staff console
    if (path.startsWith('/staff') && role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = role === 'interviewer' ? '/app/interviewer' : '/app/candidate'
      return NextResponse.redirect(url)
    }

    if (role === 'admin' && path.startsWith('/app')) {
      const url = request.nextUrl.clone()
      url.pathname = '/staff'
      return NextResponse.redirect(url)
    }

    // Candidates cannot access interviewer portal
    if (role === 'candidate' && path.startsWith('/app/interviewer')) {
      const url = request.nextUrl.clone()
      url.pathname = '/app/candidate'
      return NextResponse.redirect(url)
    }
    if (role === 'interviewer' && path.startsWith('/app/candidate')) {
      const url = request.nextUrl.clone()
      url.pathname = '/app/interviewer'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}
