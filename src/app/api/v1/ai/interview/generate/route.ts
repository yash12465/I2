import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const result = await AIService.generateInterviewSet({
      userId: body.userId || 'usr-cand-1',
      trackSlug: body.trackSlug || 'software-engineering',
      roleTitle: body.roleTitle || 'Software Engineer',
      interviewType: body.interviewType || 'Technical',
      difficulty: body.difficulty || 'Intermediate',
      numberOfQuestions: body.numberOfQuestions || 5,
      focusTopics: body.focusTopics,
    })
    return NextResponse.json({ success: true, data: result })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
