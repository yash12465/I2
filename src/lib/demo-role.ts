// Demo-login role, kept in a cookie so the middleware can route /app without Supabase.

export const DEMO_ROLE_COOKIE = 'interviewsetu_demo_role'
const ONE_DAY = 60 * 60 * 24
const DEMO_ROLES = new Set(['candidate', 'interviewer', 'admin'])

function writeCookie(value: string, maxAge: number) {
  if (process.env.NODE_ENV !== 'development') return
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in older Safari and Firefox, which we support.
  document.cookie = `${DEMO_ROLE_COOKIE}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`
}

export const setDemoRoleCookie = (role: string) => {
  if (DEMO_ROLES.has(role)) writeCookie(role, ONE_DAY)
}
export const clearDemoRoleCookie = () => writeCookie('', 0)

export function getDemoRoleCookie(): string | undefined {
  if (process.env.NODE_ENV !== 'development' || typeof document === 'undefined') return undefined

  const cookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${DEMO_ROLE_COOKIE}=`))
  const value = cookie?.slice(DEMO_ROLE_COOKIE.length + 1)
  return value && DEMO_ROLES.has(value) ? value : undefined
}
