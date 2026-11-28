import { NextRequest, NextResponse } from 'next/server'
import { PaymentService } from '@/lib/services/payment-service'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const payment = await PaymentService.rejectPayment(
      id,
      body.adminId || 'Super Admin',
      body.reason || body.note || 'Payment proof rejected.'
    )
    return NextResponse.json({ success: true, data: payment })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
