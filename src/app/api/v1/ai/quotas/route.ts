import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(['candidate'])
    if (!auth.ok) return auth.response
    const usage = await AIService.getStudentUsage(auth.actor.id)
    return NextResponse.json({ success: true, data: usage })
  } catch (err: any) {
    console.error('Unable to load AI usage.', err)
    return NextResponse.json({ success: false, error: 'Unable to load AI usage.' }, { status: 500 })
  }
}
