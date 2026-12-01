import { NextRequest, NextResponse } from 'next/server'
import { authorizeRoomAccess } from '@/lib/room-access'
import { getAuthenticatedActor } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    if (
      process.env.NODE_ENV === 'development' &&
      auth.actor.isDemo &&
      id === 'practice-interview' &&
      (auth.actor.role === 'candidate' || auth.actor.role === 'interviewer')
    ) {
      return NextResponse.json({
        success: true,
        data: {
          allowed: true,
          bookingId: id,
          role: auth.actor.role,
          bookingRef: 'LOCAL-PRACTICE',
        },
      })
    }

    const access = await authorizeRoomAccess(id, {
      id: auth.actor.id,
      role: auth.actor.role,
    })
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.reason, data: { allowed: false } },
        { status: 403 },
      )
    }

    return NextResponse.json({ success: true, data: access })
  } catch (err: any) {
    console.error('Unable to authorize room access.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to authorize room access.' },
      { status: 500 },
    )
  }
}
