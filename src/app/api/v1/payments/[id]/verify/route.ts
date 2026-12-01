import { NextRequest, NextResponse } from 'next/server'
import { PaymentService } from '@/lib/services/payment-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return auth.response
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const payment = await PaymentService.verifyPayment(id, auth.actor.name, body.note)
    return NextResponse.json({ success: true, data: payment })
  } catch (err: any) {
    console.error('Unable to verify payment.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to verify payment.' },
      { status: 400 },
    )
  }
}
