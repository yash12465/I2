import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const updated = await BookingService.markNoShow(id, body.actor || 'interviewer', body.reason)
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
