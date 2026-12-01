import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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
    const body = await req.json()
    const updated = await BookingService.rescheduleBooking(
      id,
      body.newDate,
      body.newTime,
      body.reason,
      auth.actor.name,
    )
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    console.error('Unable to reschedule booking.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to reschedule booking.' },
      { status: 400 },
    )
  }
}
