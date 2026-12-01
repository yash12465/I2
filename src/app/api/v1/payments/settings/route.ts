import { NextRequest, NextResponse } from 'next/server'
import { PaymentService } from '@/lib/services/payment-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET() {
  try {
    const auth = await requireRole(['candidate', 'interviewer', 'admin'])
    if (!auth.ok) return auth.response
    const settings = await PaymentService.getSettings()
    return NextResponse.json({ success: true, data: settings })
  } catch (err: any) {
    console.error('Unable to load payment settings.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load payment settings.' },
      { status: 500 },
    )
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const updated = await PaymentService.updateSettings(body)
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    console.error('Unable to update payment settings.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to update payment settings.' },
      { status: 400 },
    )
  }
}
