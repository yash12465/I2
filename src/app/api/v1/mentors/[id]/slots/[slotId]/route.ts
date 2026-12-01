import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; slotId: string }> },
) {
  try {
    const { id, slotId } = await params
    const auth = await requireRole(['interviewer', 'admin'])
    if (!auth.ok) return auth.response
    if (auth.actor.role === 'interviewer' && id !== auth.actor.id) {
      return NextResponse.json(
        { success: false, error: 'Availability slot not found' },
        { status: 404 },
      )
    }
    const success = await BookingService.deleteSlot(slotId, id)
    return NextResponse.json({ success })
  } catch (err: any) {
    console.error('Unable to delete availability slot.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to delete availability slot.' },
      { status: 400 },
    )
  }
}
