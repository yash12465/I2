import { NextRequest, NextResponse } from 'next/server'
import { PaymentService } from '@/lib/services/payment-service'
import { getAuthenticatedActor } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const checkout = await PaymentService.getCheckout(id, auth.actor.id)
    return NextResponse.json({ success: true, data: checkout })
  } catch (err: any) {
    console.error('Unable to load booking checkout.', err)
    return NextResponse.json({ success: false, error: 'Unable to load checkout.' }, { status: 400 })
  }
}
