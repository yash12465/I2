import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const body = await req.json()
    const result = await AIService.analyzeResume({
      userId: auth.actor.id,
      resumeText: body.resumeText || '',
      resumeFilePath: body.resumeFilePath,
    })
    return NextResponse.json({ success: true, data: result })
  } catch (err: any) {
    console.error('Unable to analyze resume.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to analyze resume.' },
      { status: 400 },
    )
  }
}
