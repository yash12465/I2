import { NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'

export async function GET() {
  try {
    const diagnostics = AIService.getDiagnostics()
    return NextResponse.json({ success: true, data: diagnostics })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
