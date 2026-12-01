import { NextRequest, NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json().catch(() => ({}))
    const session = InterviewSetuService.createAISession({
      candidateId: auth.actor.id,
      trackTitle: body.trackTitle || 'Software Engineering',
      mode: body.mode || 'Realistic Mock',
      topic: body.topic || 'Project explanation & architecture trade-offs',
      durationMinutes: body.durationMinutes || 20,
    })

    return NextResponse.json(
      {
        success: true,
        data: session,
      },
      { status: 201 },
    )
  } catch (err: any) {
    console.error('Unable to create interview session.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to create interview session.' },
      { status: 500 },
    )
  }
}
