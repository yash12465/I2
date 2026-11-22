import { initialBookings } from '../data/mock-db'

export interface SubmitReviewParams {
  bookingId: string
  candidateId: string
  candidateName?: string
  mentorId: string
  rating: number
  technicalRating?: number
  communicationRating?: number
  reviewText: string
}

export interface CandidateScorecardParams {
  bookingId: string
  mentorId: string
  overallScore: number
  hireRecommendation: 'strong_hire' | 'hire' | 'weak_hire' | 'no_hire'
  strengths: string
  improvementAreas: string
  suggestedNextPractice?: string
  rubrics?: {
    domainKnowledge?: number
    problemSolving?: number
    communication?: number
    cultureFit?: number
  }
  detailedNotes?: string
}

export interface ModerateReviewParams {
  isApproved?: boolean
  isFlagged?: boolean
  flagReason?: string
}

export interface ReviewItem {
  id: string
  bookingId: string
  candidateId: string
  candidateName: string
  mentorId: string
  rating: number
  technicalRating: number
  communicationRating: number
  reviewText: string
  isApproved: boolean
  isFlagged: boolean
  flagReason: string | null
  createdAt: string
  updatedAt: string
}

const reviewsStore: ReviewItem[] = [
  {
    id: 'rev-1',
    bookingId: 'bk-1',
    candidateId: 'usr-cand-1',
    candidateName: 'Aarav Kumar',
    mentorId: 'usr-mentor-1',
    rating: 5,
    technicalRating: 5,
    communicationRating: 5,
    reviewText: 'Exceptional mock interview! Riya helped identify gaps in my system design explanations.',
    isApproved: true,
    isFlagged: false,
    flagReason: null,
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
]

const scorecardsByBookingId = new Map<string, any>()

export const ReviewService = {
  submitReview: async (params: SubmitReviewParams) => {
    if (!params.bookingId || !params.mentorId || !params.candidateId) {
      throw new Error('Missing required fields: bookingId, mentorId, and candidateId are mandatory.')
    }
    if (typeof params.rating !== 'number' || params.rating < 1 || params.rating > 5) {
      throw new Error('Rating must be a number between 1 and 5.')
    }
    if (!params.reviewText || !params.reviewText.trim()) {
      throw new Error('Review text is required.')
    }

    const reviewId = 'rev-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000)
    const now = new Date().toISOString()

    const newReview: ReviewItem = {
      id: reviewId,
      bookingId: params.bookingId,
      candidateId: params.candidateId,
      candidateName: params.candidateName || 'Candidate',
      mentorId: params.mentorId,
      rating: Math.round(params.rating),
      technicalRating: params.technicalRating || 5,
      communicationRating: params.communicationRating || 5,
      reviewText: params.reviewText.trim(),
      isApproved: true,
      isFlagged: false,
      flagReason: null,
      createdAt: now,
      updatedAt: now,
    }

    reviewsStore.unshift(newReview)
    return newReview
  },

  getReviews: async (filter?: { mentorId?: string; isApproved?: boolean; isFlagged?: boolean }) => {
    return reviewsStore.filter((r) => {
      if (filter?.mentorId && r.mentorId !== filter.mentorId) return false
      if (filter?.isApproved !== undefined && r.isApproved !== filter.isApproved) return false
      if (filter?.isFlagged !== undefined && r.isFlagged !== filter.isFlagged) return false
      return true
    })
  },

  getReviewById: async (id: string) => {
    return reviewsStore.find((r) => r.id === id) || null
  },

  moderateReview: async (id: string, params: ModerateReviewParams) => {
    const existing = reviewsStore.find((r) => r.id === id)
    if (!existing) {
      throw new Error(`Review ${id} not found`)
    }

    if (params.isApproved !== undefined) existing.isApproved = params.isApproved
    if (params.isFlagged !== undefined) existing.isFlagged = params.isFlagged
    if (params.flagReason !== undefined) existing.flagReason = params.flagReason
    existing.updatedAt = new Date().toISOString()

    return existing
  },

  getMentorStats: async (mentorId: string) => {
    const approvedReviews = reviewsStore.filter(
      (r) => r.mentorId === mentorId && r.isApproved
    )
    const total = approvedReviews.length

    if (total === 0) {
      return {
        averageRating: 5.0,
        totalReviews: 0,
        technicalAverage: 5.0,
        communicationAverage: 5.0,
        breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      }
    }

    const sumRating = approvedReviews.reduce((acc, r) => acc + r.rating, 0)
    const sumTech = approvedReviews.reduce((acc, r) => acc + (r.technicalRating || 5), 0)
    const sumComm = approvedReviews.reduce((acc, r) => acc + (r.communicationRating || 5), 0)

    const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    approvedReviews.forEach((r) => {
      const star = Math.min(Math.max(r.rating, 1), 5)
      breakdown[star] = (breakdown[star] || 0) + 1
    })

    return {
      averageRating: parseFloat((sumRating / total).toFixed(1)),
      totalReviews: total,
      technicalAverage: parseFloat((sumTech / total).toFixed(1)),
      communicationAverage: parseFloat((sumComm / total).toFixed(1)),
      breakdown,
    }
  },

  submitScorecard: async (params: CandidateScorecardParams) => {
    if (!params.bookingId || !params.mentorId) {
      throw new Error('Missing bookingId or mentorId')
    }

    const scorecard = {
      submittedAt: new Date().toISOString(),
      mentorId: params.mentorId,
      overallScore: params.overallScore,
      hireRecommendation: params.hireRecommendation,
      strengths: params.strengths,
      improvementAreas: params.improvementAreas,
      suggestedNextPractice: params.suggestedNextPractice || '',
      rubrics: params.rubrics || {
        domainKnowledge: 8,
        problemSolving: 8,
        communication: 8,
        cultureFit: 9,
      },
      detailedNotes: params.detailedNotes || '',
    }

    scorecardsByBookingId.set(params.bookingId, scorecard)
    return scorecard
  },

  getScorecard: async (bookingId: string) => {
    return scorecardsByBookingId.get(bookingId) || null
  },
}
