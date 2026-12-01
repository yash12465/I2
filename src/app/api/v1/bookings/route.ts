import { NextRequest, NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { BookingService } from '@/lib/services/booking-service'
import { getAuthenticatedActor, requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const bookings = await BookingService.getBookings(auth.actor.id, auth.actor.role)
    return NextResponse.json({ success: true, count: bookings.length, data: bookings })
  } catch (err: any) {
    console.error('Unable to load bookings.', err)
    return NextResponse.json({ success: false, error: 'Unable to load bookings.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body: unknown = await req.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: 'Invalid booking details.' },
        { status: 400 },
      )
    }

    const input = body as Record<string, unknown>
    const mentorId = typeof input.mentorId === 'string' ? input.mentorId : ''
    const mentor = InterviewSetuService.getMentorById(mentorId)
    if (
      !mentor ||
      mentor.role !== 'interviewer' ||
      mentor.status !== 'active' ||
      mentor.interviewerProfile?.verificationStatus !== 'approved'
    ) {
      return NextResponse.json(
        { success: false, error: 'This interviewer is not available for booking.' },
        { status: 404 },
      )
    }

    const durationMinutes = input.durationMinutes
    if (durationMinutes !== 30 && durationMinutes !== 45 && durationMinutes !== 60) {
      return NextResponse.json(
        { success: false, error: 'Choose a 30, 45, or 60 minute interview.' },
        { status: 400 },
      )
    }

    const scheduledDate = typeof input.scheduledDate === 'string' ? input.scheduledDate : ''
    const scheduledTime = typeof input.scheduledTime === 'string' ? input.scheduledTime : ''
    const slotId = typeof input.slotId === 'string' ? input.slotId : ''
    const briefInput =
      input.brief && typeof input.brief === 'object' && !Array.isArray(input.brief)
        ? (input.brief as Record<string, unknown>)
        : null
    const targetRole =
      typeof briefInput?.targetRole === 'string' ? briefInput.targetRole.trim() : ''
    const focusArea = typeof briefInput?.focusArea === 'string' ? briefInput.focusArea.trim() : ''
    const notes = typeof briefInput?.notes === 'string' ? briefInput.notes.trim() : ''
    const consentToShare = briefInput?.consentToShare === true

    if (
      !slotId ||
      !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) ||
      !/^\d{2}:\d{2}$/.test(scheduledTime) ||
      !targetRole ||
      targetRole.length > 120 ||
      focusArea.length > 240 ||
      notes.length > 2000
    ) {
      return NextResponse.json(
        { success: false, error: 'Complete the interview time and preparation brief.' },
        { status: 400 },
      )
    }

    const packageByDuration = {
      30: { serviceName: 'Focused Sprint', pricePaise: 79900 },
      45: {
        serviceName: 'Full Mock Interview',
        pricePaise: Math.max(0, Math.round((mentor.interviewerProfile.hourlyRate || 1199) * 100)),
      },
      60: { serviceName: 'Deep Dive & Defence', pricePaise: 169900 },
    } as const
    const interviewPackage = packageByDuration[durationMinutes]

    const booking = await BookingService.createBooking({
      candidateId: auth.actor.id,
      candidateName: auth.actor.name,
      mentorId,
      trackTitle: targetRole,
      serviceName: interviewPackage.serviceName,
      scheduledDate,
      scheduledTime,
      durationMinutes,
      pricePaise: interviewPackage.pricePaise,
      slotId,
      brief: {
        targetRole,
        focusArea,
        notes: consentToShare ? notes : '',
        consentToShare,
      },
    })
    return NextResponse.json({ success: true, data: booking }, { status: 201 })
  } catch (err: any) {
    console.error('Unable to create booking.', err)
    if (err instanceof Error && /slot|unavailable|passed|duration/i.test(err.message)) {
      return NextResponse.json({ success: false, error: err.message }, { status: 409 })
    }
    return NextResponse.json(
      { success: false, error: 'Unable to create booking.' },
      { status: 400 },
    )
  }
}
