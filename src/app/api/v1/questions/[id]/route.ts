import { NextRequest, NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['candidate'])
  if (!auth.ok) return auth.response
  const { id } = await params
  const question = InterviewSetuService.getQuestionById(id)

  if (!question) {
    return NextResponse.json(
      { success: false, error: `Question with id '${id}' not found` },
      { status: 404 },
    )
  }

  return NextResponse.json({ success: true, data: question })
}
