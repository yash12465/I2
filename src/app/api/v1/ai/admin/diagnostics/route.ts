import { NextResponse } from 'next/server'
import { AIService } from '@/lib/ai/ai-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET() {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return auth.response
    const diagnostics = AIService.getDiagnostics()
    return NextResponse.json({ success: true, data: diagnostics })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
