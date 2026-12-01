export const APP_ROLES = ['candidate', 'interviewer', 'admin'] as const

export type AppRole = (typeof APP_ROLES)[number]

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && APP_ROLES.some((role) => role === value)
}

export function isAccountSuspended(status: unknown): boolean {
  return status === 'suspended'
}

export function canAccessRole(actorRole: AppRole, allowedRoles: readonly AppRole[]): boolean {
  return allowedRoles.includes(actorRole)
}

export function appRoleHomePath(role: AppRole): string {
  if (role === 'admin') return '/staff'
  if (role === 'interviewer') return '/app/interviewer'
  return '/app/candidate'
}

export function isUnpersistedApiMutation(method: string, path: string): boolean {
  if (path === '/api/v1/questions/saved' && method === 'PUT') return false

  return (
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ||
    (method === 'GET' && /^\/api\/v1\/bookings\/[^/]+\/checkout$/.test(path))
  )
}
