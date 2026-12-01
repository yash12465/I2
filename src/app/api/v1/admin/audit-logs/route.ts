import { NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'

export async function GET() {
  const auth = await requireRole(['admin'])
  if (!auth.ok) return auth.response
  const logs = InterviewSetuService.getAuditLogs()
  return NextResponse.json({
    success: true,
    count: logs.length,
    data: logs,
  })
}
