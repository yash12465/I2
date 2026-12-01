import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const result = await AIService.analyzeJobDescription({
      userId: auth.actor.id,
      jdText: body.jdText || '',
      roleTitle: body.roleTitle,
      companyName: body.companyName,
      candidateProfileText: body.candidateProfileText,
    })
    return NextResponse.json({ success: true, data: result })
  } catch (err: any) {
    console.error('Unable to analyze job description.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to analyze job description.' },
      { status: 400 },
    )
  }
}
