import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor } from '@/lib/supabase/authorization'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const success = await BookingService.markNotificationRead(id, auth.actor.id)
    return NextResponse.json({ success })
  } catch (err: any) {
    console.error('Unable to update notification.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to update notification.' },
      { status: 400 },
    )
  }
}
