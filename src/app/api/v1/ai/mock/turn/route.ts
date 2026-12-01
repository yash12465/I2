import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const answerText = body.answerText || body.candidateAnswer
    if (!body.sessionId || !answerText) {
      return NextResponse.json(
        { success: false, error: 'Missing sessionId or answerText' },
        { status: 400 },
      )
    }

    const session = InterviewSetuService.getAISession(body.sessionId)
    if (!session || session.candidateId !== auth.actor.id) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 })
    }

    const result = await AIService.processMockTurn(session, answerText)
    if (result.isComplete) {
      await AIService.finalizeMockSession(session)
    }

    return NextResponse.json({
      success: true,
      data: {
        candidateTurn: result.candTurn,
        interviewerTurn: result.aiTurn,
        isComplete: result.isComplete,
      },
    })
  } catch (err: any) {
    console.error('Unable to submit mock interview answer.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to submit mock interview answer.' },
      { status: 400 },
    )
  }
}
