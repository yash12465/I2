import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()
    const slot = await BookingService.createSlot({
      mentorId: id,
      date: body.date,
      startTime: body.startTime,
      endTime: body.endTime,
      timezone: body.timezone,
      isBlocked: body.isBlocked,
      isRecurring: body.isRecurring,
      recurringPattern: body.recurringPattern,
    })
    return NextResponse.json({ success: true, data: slot }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
