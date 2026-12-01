import { NextRequest, NextResponse } from 'next/server'
import { ReviewService } from '@/lib/services/review-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return auth.response
    const { id } = await params
    const body = await req.json()
    const updated = await ReviewService.moderateReview(id, {
      isApproved: body.isApproved,
      isFlagged: body.isFlagged,
      flagReason: body.flagReason,
    })
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
