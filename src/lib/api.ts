// Unified client for InterviewSetu internal Next.js API (/api/v1).
// Works in both server components and client components.

const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, '')

export const API_BASE_URL =
  configuredApiBaseUrl ||
  (typeof window !== 'undefined'
    ? ''
    : (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, ''))

export const apiUrl = (path: string) =>
  `${API_BASE_URL}/api/v1${path.startsWith('/') ? path : `/${path}`}`

export const shouldUseLocalDemoSignaling = () =>
  process.env.NODE_ENV === 'development' &&
  !configuredApiBaseUrl &&
  !process.env.NEXT_PUBLIC_SIGNALING_URL?.trim()

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)

  if (configuredApiBaseUrl && typeof window !== 'undefined') {
    const { createClient } = await import('./supabase/client')
    const {
      data: { session },
      error,
    } = await createClient().auth.getSession()

    if (error) throw error
    if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`)
  }

  return fetch(apiUrl(path), {
    ...init,
    cache: init.cache ?? 'no-store',
    headers,
  })
}

/** WebSocket for native interview room signaling. Media stays peer-to-peer in browsers. */
export const signalUrl = () => {
  const configuredSignalUrl = process.env.NEXT_PUBLIC_SIGNALING_URL?.trim()
  if (configuredSignalUrl) return configuredSignalUrl.replace(/\/+$/, '')

  if (configuredApiBaseUrl) {
    const wsBase = configuredApiBaseUrl.replace(/^http/, 'ws')
    return `${wsBase}/ws`
  }

  if (typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${proto}//${window.location.host}/ws`
  }
  return `${(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/^http/, 'ws')}/ws`
}

type Envelope<T> = { success?: boolean; data?: T; error?: string }

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

/** Fetch an endpoint and unwrap `{ success, data }`. Throws ApiError on non-2xx. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const res = await apiFetch(path, {
    cache: 'no-store',
    ...init,
    headers,
  })
  const json = (await res.json().catch(() => ({}))) as Envelope<T>
  if (!res.ok) throw new ApiError(json.error || `Request failed (${res.status})`, res.status)
  return json.data as T
}

/** Same as `api`, but returns null for 404 (for "not found" pages). */
export async function apiOrNull<T>(path: string): Promise<T | null> {
  try {
    return await api<T>(path)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}
