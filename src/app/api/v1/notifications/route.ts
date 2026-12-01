import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const notifications = await BookingService.getNotifications(auth.actor.id)
    return NextResponse.json({ success: true, count: notifications.length, data: notifications })
  } catch (err: any) {
    console.error('Unable to load notifications.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load notifications.' },
      { status: 500 },
    )
  }
}
