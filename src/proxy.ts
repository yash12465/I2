import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    '/app/:path*',
    '/staff/:path*',
    '/api/v1/:path*',
    '/login',
    '/register',
    '/forgot-password',
  ],
}
