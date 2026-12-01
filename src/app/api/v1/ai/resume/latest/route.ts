import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const analysis = await AIService.getLatestResumeAnalysis(auth.actor.id)
    return NextResponse.json({ success: true, data: analysis })
  } catch (err: any) {
    console.error('Unable to load resume analysis.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load resume analysis.' },
      { status: 500 },
    )
  }
}
