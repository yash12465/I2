import { NextRequest, NextResponse } from 'next/server'
import { SupportService } from '@/lib/services/support-service'
import { getAuthenticatedActor, requireRole } from '@/lib/supabase/authorization'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const auth = await getAuthenticatedActor()
    if (!auth.ok) return auth.response
    const ticket = await SupportService.getTicketById(id)
    if (!ticket) {
      return NextResponse.json(
        { success: false, error: 'Support ticket not found' },
        { status: 404 },
      )
    }
    if (auth.actor.role !== 'admin' && ticket.userId !== auth.actor.id) {
      return NextResponse.json(
        { success: false, error: 'Support ticket not found' },
        { status: 404 },
      )
    }
    return NextResponse.json({ success: true, data: ticket })
  } catch (err: any) {
    console.error('Unable to load support ticket.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to load support ticket.' },
      { status: 500 },
    )
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return auth.response
    const { id } = await params
    const body = await req.json()
    const updated = await SupportService.updateTicket(id, {
      status: body.status,
      adminResponse: body.adminResponse,
      resolvedBy: auth.actor.name,
    })
    return NextResponse.json({ success: true, data: updated })
  } catch (err: any) {
    console.error('Unable to update support ticket.', err)
    return NextResponse.json(
      { success: false, error: 'Unable to update support ticket.' },
      { status: 400 },
    )
  }
}
