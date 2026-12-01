import { NextRequest, NextResponse } from 'next/server'
import { PaymentService } from '@/lib/services/payment-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return auth.response
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') || undefined
    const queue = await PaymentService.listQueue(status)
    return NextResponse.json({ success: true, count: queue.length, data: queue })
  } catch (err: any) {
    console.error('Unable to load payment review queue.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load payment review queue.' },
      { status: 500 },
    )
  }
}
