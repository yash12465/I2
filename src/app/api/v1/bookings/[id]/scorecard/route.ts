import { NextRequest, NextResponse } from 'next/server'
import { ReviewService } from '@/lib/services/review-service'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const scorecard = await ReviewService.getScorecard(id)
    if (!scorecard) {
      return NextResponse.json(
        { success: false, error: 'Scorecard not found for this booking' },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, data: scorecard })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const scorecard = await ReviewService.submitScorecard({
      bookingId: id,
      mentorId: body.mentorId,
      overallScore: Number(body.overallScore || 85),
      hireRecommendation: body.hireRecommendation || 'hire',
      strengths: body.strengths || '',
      improvementAreas: body.improvementAreas || '',
      suggestedNextPractice: body.suggestedNextPractice,
      rubrics: body.rubrics,
      detailedNotes: body.detailedNotes,
    })
    return NextResponse.json({ success: true, data: scorecard }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
