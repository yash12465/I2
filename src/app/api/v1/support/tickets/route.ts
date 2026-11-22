import { NextRequest, NextResponse } from 'next/server'
import { SupportService } from '@/lib/services/support-service'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId') || undefined
    const status = searchParams.get('status') || undefined
    const category = searchParams.get('category') || undefined

    const tickets = await SupportService.getTickets({ userId, status, category })
    return NextResponse.json({ success: true, count: tickets.length, data: tickets })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const ticket = await SupportService.createTicket({
      userId: body.userId,
      userName: body.userName,
      userEmail: body.userEmail,
      userRole: body.userRole,
      subject: body.subject,
      category: body.category,
      message: body.message,
      priority: body.priority,
    })
    return NextResponse.json({ success: true, data: ticket }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}
