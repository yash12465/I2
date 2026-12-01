import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor, requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const booking = await BookingService.getBookingById(id)
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 })
    }
    if (
      auth.actor.role !== 'admin' &&
      booking.candidateId !== auth.actor.id &&
      booking.mentorId !== auth.actor.id
    ) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: booking })
  } catch (err: any) {
    console.error('Unable to load booking.', err)
    return NextResponse.json({ success: false, error: 'Unable to load booking.' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return auth.response
    const { id } = await params
    const body = await req.json()
    const updated = await BookingService.updateStatus(id, body.status, auth.actor.name)
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    console.error('Unable to update booking status.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to update booking status.' },
      { status: 400 },
    )
  }
}
