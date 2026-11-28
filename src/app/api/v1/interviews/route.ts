import { NextRequest, NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const candidateId = searchParams.get('candidateId') || undefined
    const sessions =
      typeof InterviewSetuService.listAISessions === 'function'
        ? InterviewSetuService.listAISessions(candidateId)
        : []
    if (sessions.length === 0) {
      const demo = InterviewSetuService.getAISession('sess-demo-1')
      if (demo && (!candidateId || demo.candidateId === candidateId)) {
        sessions.push(demo)
      }
    }
    return NextResponse.json({ success: true, count: sessions.length, data: sessions })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
