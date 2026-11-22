import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const answerText = body.answerText || body.candidateAnswer
    if (!body.sessionId || !answerText) {
      return NextResponse.json(
        { success: false, error: 'Missing sessionId or answerText' },
        { status: 400 }
      )
    }

    const session = InterviewSetuService.getAISession(body.sessionId)
    if (!session) {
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
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
