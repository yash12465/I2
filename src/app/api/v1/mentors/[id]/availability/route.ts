import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const duration = Number(new URL(req.url).searchParams.get('duration') || 45)
    if (![30, 45, 60].includes(duration)) {
      return NextResponse.json(
        { success: false, error: 'Duration must be 30, 45, or 60 minutes.' },
        { status: 400 },
      )
    }

    const availability = await BookingService.getMentorAvailability(id, duration)
    return NextResponse.json({ success: true, data: availability })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
