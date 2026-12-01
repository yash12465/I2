import { NextRequest, NextResponse } from 'next/server'
import { SupportService } from '@/lib/services/support-service'
import { getAuthenticatedActor } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') || undefined
    const category = searchParams.get('category') || undefined

    const tickets = await SupportService.getTickets({
      userId: auth.actor.role === 'admin' ? undefined : auth.actor.id,
      status,
      category,
    })
    return NextResponse.json({ success: true, count: tickets.length, data: tickets })
  } catch (err: any) {
    console.error('Unable to load support tickets.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load support tickets.' },
      { status: 500 },
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const body = await req.json()
    const ticket = await SupportService.createTicket({
      userId: auth.actor.id,
      userName: auth.actor.name,
      userEmail: auth.actor.email ?? '',
      userRole: auth.actor.role,
      subject: body.subject,
      category: body.category,
      message: body.message,
    })
    return NextResponse.json({ success: true, data: ticket }, { status: 201 })
  } catch (err: any) {
    console.error('Unable to create support ticket.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to create support ticket.' },
      { status: 400 },
    )
  }
}
