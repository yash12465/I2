import { NextRequest, NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const sessions =
      typeof InterviewSetuService.listAISessions === 'function'
        ? InterviewSetuService.listAISessions(auth.actor.id)
        : []
    if (sessions.length === 0) {
      const demo = InterviewSetuService.getAISession('sess-demo-1')
      if (demo && demo.candidateId === auth.actor.id) {
        sessions.push(demo)
      }
    }
    return NextResponse.json({ success: true, count: sessions.length, data: sessions })
  } catch (err: any) {
    console.error('Unable to load interview sessions.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load interview sessions.' },
      { status: 500 },
    )
  }
}
