import { NextRequest, NextResponse } from 'next/server'
import { ReviewService } from '@/lib/services/review-service'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor, requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const { searchParams } = new URL(req.url)
    const mentorId = searchParams.get('mentorId') || undefined
    const isApproved = auth.actor.role === 'admin' ? undefined : true
    const isFlagged = auth.actor.role === 'admin' ? undefined : false

    const reviews = await ReviewService.getReviews({ mentorId, isApproved, isFlagged })
    return NextResponse.json({ success: true, count: reviews.length, data: reviews })
  } catch (err: any) {
    console.error('Unable to load reviews.', err)
    return NextResponse.json({ success: false, error: 'Unable to load reviews.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const booking = await BookingService.getBookingById(body.bookingId)
    if (!booking || booking.candidateId !== auth.actor.id || booking.status !== 'completed') {
      return NextResponse.json(
        { success: false, error: 'Completed booking not found' },
        { status: 404 },
      )
    }
    const review = await ReviewService.submitReview({
      bookingId: body.bookingId,
      candidateId: auth.actor.id,
      candidateName: auth.actor.name,
      mentorId: booking.mentorId,
      rating: Number(body.rating),
      technicalRating: body.technicalRating ? Number(body.technicalRating) : undefined,
      communicationRating: body.communicationRating ? Number(body.communicationRating) : undefined,
      reviewText: body.reviewText,
    })
    return NextResponse.json({ success: true, data: review }, { status: 201 })
  } catch (err: any) {
    console.error('Unable to submit review.', err)
    return NextResponse.json({ success: false, error: 'Unable to submit review.' }, { status: 400 })
  }
}
