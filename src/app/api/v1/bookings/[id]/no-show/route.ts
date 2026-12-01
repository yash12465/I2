import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole(['interviewer', 'admin'])
    if (!auth.ok) return auth.response
    const { id } = await params
    const booking = await BookingService.getBookingById(id)
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 })
    }
    if (auth.actor.role === 'interviewer' && booking.mentorId !== auth.actor.id) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 })
    }
    const body = await req.json().catch(() => ({}))
    const updated = await BookingService.markNoShow(id, auth.actor.name, body.reason)
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    console.error('Unable to mark booking as no-show.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to update booking.' },
      { status: 400 },
    )
  }
}
