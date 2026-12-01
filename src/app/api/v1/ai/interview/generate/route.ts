import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const result = await AIService.generateInterviewSet({
      userId: auth.actor.id,
      trackSlug: body.trackSlug || 'software-engineering',
      roleTitle: body.roleTitle || 'Software Engineer',
      interviewType: body.interviewType || 'Technical',
      difficulty: body.difficulty || 'Intermediate',
      numberOfQuestions: body.numberOfQuestions || 5,
      focusTopics: body.focusTopics,
    })
    return NextResponse.json({ success: true, data: result })
  } catch (err: any) {
    console.error('Unable to generate interview questions.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to generate interview questions.' },
      { status: 400 },
    )
  }
}
