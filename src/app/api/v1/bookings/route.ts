import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId') || undefined
    const role = (searchParams.get('role') as any) || 'candidate'
    const bookings = await BookingService.getBookings(userId, role)
    return NextResponse.json({ success: true, count: bookings.length, data: bookings })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const booking = await BookingService.createBooking(body)
    return NextResponse.json({ success: true, data: booking }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
