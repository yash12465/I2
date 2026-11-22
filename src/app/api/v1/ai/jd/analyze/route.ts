import { NextRequest, NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const result = await AIService.analyzeJobDescription({
      userId: body.userId || 'usr-cand-1',
      jdText: body.jdText || '',
      roleTitle: body.roleTitle,
      companyName: body.companyName,
      candidateProfileText: body.candidateProfileText,
    })
    return NextResponse.json({ success: true, data: result })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
