import { NextRequest, NextResponse } from 'next/server'
import { ReviewService } from '@/lib/services/review-service'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor, requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const booking = await BookingService.getBookingById(id)
    if (
      !booking ||
      (auth.actor.role !== 'admin' &&
        booking.candidateId !== auth.actor.id &&
        booking.mentorId !== auth.actor.id)
    ) {
      return NextResponse.json({ success: false, error: 'Scorecard not found' }, { status: 404 })
    }
    const scorecard = await ReviewService.getScorecard(id)
    if (!scorecard) {
      return NextResponse.json(
        { success: false, error: 'Scorecard not found for this booking' },
        { status: 404 },
      )
    }
    return NextResponse.json({ success: true, data: scorecard })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole(['interviewer', 'admin'])
    if (!auth.ok) return auth.response
    const { id } = await params
    const booking = await BookingService.getBookingById(id)
    if (!booking || (auth.actor.role === 'interviewer' && booking.mentorId !== auth.actor.id)) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 })
    }
    const body = await req.json()
    const scorecard = await ReviewService.submitScorecard({
      bookingId: id,
      mentorId: auth.actor.id,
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
    console.error('Unable to submit interview scorecard.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to submit scorecard.' },
      { status: 400 },
    )
  }
}
