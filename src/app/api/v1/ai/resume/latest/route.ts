import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId') || 'usr-cand-1'
    const analysis = await AIService.getLatestResumeAnalysis(userId)
    return NextResponse.json({ success: true, data: analysis })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
