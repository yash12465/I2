import { NextRequest, NextResponse } from 'next/server'
import { PaymentService } from '@/lib/services/payment-service'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()
    const payment = await PaymentService.submitProof({
      bookingId: id,
      candidateId: body.candidateId || 'usr-cand-1',
      proofStoragePath: body.proofStoragePath || 'manual_proof',
      proofFileName: body.proofFileName,
      proofMimeType: body.proofMimeType,
      payerReference: body.payerReference,
    })
    return NextResponse.json({ success: true, data: payment }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
