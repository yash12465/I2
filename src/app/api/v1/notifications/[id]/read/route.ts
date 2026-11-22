import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const userId = body.userId || 'usr-cand-1'
    const success = await BookingService.markNotificationRead(id, userId)
    return NextResponse.json({ success })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
