import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()
    const updated = await BookingService.rescheduleBooking(
      id,
      body.newDate,
      body.newTime,
      body.reason,
      body.actor
    )
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
