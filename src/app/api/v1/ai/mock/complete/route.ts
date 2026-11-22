import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const session = InterviewSetuService.getAISession(body.sessionId)
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 })
    }

    const completed = await AIService.finalizeMockSession(session)
    return NextResponse.json({ success: true, data: completed })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
