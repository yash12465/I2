import { NextRequest, NextResponse } from 'next/server'
import { authorizeRoomAccess } from '@/lib/room-access'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(req.url)
    const roleParam = searchParams.get('role') as any
    const userIdParam = searchParams.get('userId')

    const authUser = userIdParam
      ? { id: userIdParam, role: roleParam }
      : null

    const access = await authorizeRoomAccess(id, authUser)
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.reason, data: { allowed: false } },
        { status: 403 }
      )
    }

    return NextResponse.json({ success: true, data: access })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
