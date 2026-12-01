import { NextRequest, NextResponse } from 'next/server'
import { PaymentService } from '@/lib/services/payment-service'
import { BookingService } from '@/lib/services/booking-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const booking = await BookingService.getBookingById(id)
    if (!booking || booking.candidateId !== auth.actor.id) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 })
    }
    const payment = await PaymentService.submitProof({
      bookingId: id,
      candidateId: auth.actor.id,
      proofStoragePath: body.proofStoragePath,
      proofFileName: body.proofFileName,
      proofMimeType: body.proofMimeType,
      payerReference: body.payerReference,
    })
    return NextResponse.json({ success: true, data: payment }, { status: 201 })
  } catch (err: any) {
    console.error('Unable to submit payment proof.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to submit payment proof.' },
      { status: 400 },
    )
  }
}
