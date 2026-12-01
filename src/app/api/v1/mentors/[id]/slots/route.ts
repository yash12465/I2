import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await requireRole(['interviewer', 'admin'])
    if (!auth.ok) return auth.response
    if (auth.actor.role === 'interviewer' && id !== auth.actor.id) {
      return NextResponse.json({ success: false, error: 'Interviewer not found' }, { status: 404 })
    }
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
    console.error('Unable to create availability slot.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to create availability slot.' },
      { status: 400 },
    )
  }
}
