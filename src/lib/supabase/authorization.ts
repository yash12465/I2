import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { DEMO_ROLE_COOKIE } from '@/lib/demo-role'
import { createClient } from './server'
import { canAccessRole, isAccountSuspended, isAppRole, type AppRole } from './auth-policy'

export interface AuthenticatedActor {
  id: string
  email: string | null
  name: string
  role: AppRole
  status: string
  isDemo: boolean
}

export type ActorResult =
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; response: NextResponse }

function authError(status: 401 | 403 | 503, error: string): ActorResult {
  return {
    ok: false,
    response: NextResponse.json(
      { success: false, error },
      { status, headers: { 'Cache-Control': 'private, no-store' } },
    ),
  }
}

export async function getAuthenticatedActor(): Promise<ActorResult> {
  if (process.env.NODE_ENV === 'development') {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get(DEMO_ROLE_COOKIE)?.value
    if (isAppRole(demoRole)) {
      return {
        ok: true,
        actor: {
          id:
            demoRole === 'candidate'
              ? 'usr-cand-1'
              : demoRole === 'interviewer'
                ? 'usr-mentor-1'
                : 'adm-demo-1',
          email:
            demoRole === 'candidate'
              ? 'aarav@example.com'
              : demoRole === 'interviewer'
                ? 'riya.mehta@example.com'
                : 'admin@interviewsetu.demo',
          name:
            demoRole === 'candidate'
              ? 'Aarav Kumar'
              : demoRole === 'interviewer'
                ? 'Riya Mehta'
                : 'Development Admin',
          role: demoRole,
          status: 'active',
          isDemo: true,
        },
      }
    }
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authFailure,
  } = await supabase.auth.getUser()

  if (authFailure || !user) return authError(401, 'Authentication required.')

  const { data: profile, error: profileFailure } = await supabase
    .from('users')
    .select('name, role, status')
    .eq('id', user.id)
    .maybeSingle()

  if (profileFailure) {
    console.error('Unable to verify the authenticated user profile.', profileFailure.code)
    return authError(503, 'Unable to verify account permissions. Please try again.')
  }

  if (!profile || !isAppRole(profile.role)) {
    return authError(403, 'An active application profile is required.')
  }

  if (isAccountSuspended(profile.status)) {
    return authError(403, 'This account is suspended.')
  }

  return {
    ok: true,
    actor: {
      id: user.id,
      email: user.email ?? null,
      name: typeof profile.name === 'string' ? profile.name : (user.email ?? 'User'),
      role: profile.role,
      status: typeof profile.status === 'string' ? profile.status : 'active',
      isDemo: false,
    },
  }
}

export async function requireRole(allowedRoles: readonly AppRole[]): Promise<ActorResult> {
  const result = await getAuthenticatedActor()
  if (!result.ok) return result
  if (!canAccessRole(result.actor.role, allowedRoles)) {
    return authError(403, 'You do not have permission to perform this action.')
  }
  return result
}
