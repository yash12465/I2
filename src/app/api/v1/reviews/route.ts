import { NextRequest, NextResponse } from 'next/server'
import { ReviewService } from '@/lib/services/review-service'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const mentorId = searchParams.get('mentorId') || undefined
    const isApprovedStr = searchParams.get('isApproved')
    const isFlaggedStr = searchParams.get('isFlagged')

    const isApproved = isApprovedStr !== null ? isApprovedStr === 'true' : undefined
    const isFlagged = isFlaggedStr !== null ? isFlaggedStr === 'true' : undefined

    const reviews = await ReviewService.getReviews({ mentorId, isApproved, isFlagged })
    return NextResponse.json({ success: true, count: reviews.length, data: reviews })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const review = await ReviewService.submitReview({
      bookingId: body.bookingId,
      candidateId: body.candidateId,
      candidateName: body.candidateName,
      mentorId: body.mentorId,
      rating: Number(body.rating),
      technicalRating: body.technicalRating ? Number(body.technicalRating) : undefined,
      communicationRating: body.communicationRating ? Number(body.communicationRating) : undefined,
      reviewText: body.reviewText,
    })
    return NextResponse.json({ success: true, data: review }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
