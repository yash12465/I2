import { NextRequest, NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['candidate'])
  if (!auth.ok) return auth.response
  const { id } = await params
  const session = InterviewSetuService.getAISession(id)

  if (!session || session.candidateId !== auth.actor.id) {
    return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 })
  }

  if (!session.report) {
    return NextResponse.json(
      { success: false, error: 'The interview report is not ready yet.' },
      { status: 409 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      sessionId: session.id,
      trackTitle: session.trackTitle,
      mode: session.mode,
      durationMinutes: session.durationMinutes,
      scoreOverall: session.scoreOverall,
      completedAt: session.completedAt,
      report: session.report,
    },
  })
}
