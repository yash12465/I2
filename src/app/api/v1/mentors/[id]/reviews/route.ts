import { NextRequest, NextResponse } from 'next/server'
import { ReviewService } from '@/lib/services/review-service'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const reviews = await ReviewService.getReviews({ mentorId: id, isApproved: true })
    const stats = await ReviewService.getMentorStats(id)
    return NextResponse.json({ success: true, stats, count: reviews.length, data: reviews })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
