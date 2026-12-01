import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor } from '@/lib/supabase/authorization'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    if (id !== auth.actor.id) {
      return NextResponse.json({ success: false, error: 'Preferences not found' }, { status: 404 })
    }
    const preferences = await BookingService.getNotificationPreferences(auth.actor.id)
    return NextResponse.json({ success: true, data: preferences })
  } catch (err: any) {
    console.error('Unable to load notification preferences.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load notification preferences.' },
      { status: 500 },
    )
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    if (id !== auth.actor.id) {
      return NextResponse.json({ success: false, error: 'Preferences not found' }, { status: 404 })
    }
    const body = await req.json()
    const preferences: {
      emailBookingAlerts?: boolean
      emailReminders?: boolean
      inappAlerts?: boolean
      marketingUpdates?: boolean
    } = {}
    for (const key of [
      'emailBookingAlerts',
      'emailReminders',
      'inappAlerts',
      'marketingUpdates',
    ] as const) {
      if (key in body) {
        if (typeof body[key] !== 'boolean') {
          return NextResponse.json(
            { success: false, error: `Invalid value for ${key}.` },
            { status: 400 },
          )
        }
        preferences[key] = body[key]
      }
    }
    const updated = await BookingService.updateNotificationPreferences(auth.actor.id, preferences)
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    console.error('Unable to update notification preferences.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to update notification preferences.' },
      { status: 400 },
    )
  }
}
