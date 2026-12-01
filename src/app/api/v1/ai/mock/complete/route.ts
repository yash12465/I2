import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const session = InterviewSetuService.getAISession(body.sessionId)
    if (!session || session.candidateId !== auth.actor.id) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 })
    }

    const completed = await AIService.finalizeMockSession(session)
    return NextResponse.json({ success: true, data: completed })
  } catch (err: any) {
    console.error('Unable to complete mock interview.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to complete mock interview.' },
      { status: 400 },
    )
  }
}
