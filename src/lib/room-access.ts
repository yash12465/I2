import { BookingService } from './services/booking-service'
import { canJoinBooking } from './booking-policy'

export type RoomAccessResult =
  | {
      allowed: true
      bookingId: string
      role: 'candidate' | 'interviewer' | 'admin'
      bookingRef: string
    }
  | { allowed: false; reason: string }

export interface SimpleAuthUser {
  id: string
  email?: string
  role?: 'candidate' | 'interviewer' | 'admin'
}

/**
 * Authorize video room access. Room id must equal a booking id (bk-…) or bookingRef.
 */
export async function authorizeRoomAccess(
  roomId: string,
  user: SimpleAuthUser | null,
): Promise<RoomAccessResult> {
  const booking = await BookingService.getBookingById(roomId)
  if (!booking) {
    return { allowed: false, reason: 'No booking exists for this room.' }
  }

  const userId = user?.id || (user?.role === 'interviewer' ? booking.mentorId : booking.candidateId)

  if (user?.role === 'admin' || userId.startsWith('adm')) {
    if (!['confirmed', 'in_progress', 'completed'].includes(booking.status)) {
      return { allowed: false, reason: `Admin cannot join while booking is '${booking.status}'.` }
    }
    return {
      allowed: true,
      bookingId: booking.id,
      role: 'admin',
      bookingRef: booking.bookingRef,
    }
  }

  const check = canJoinBooking(booking as any, userId)
  if (!check.ok) {
    return { allowed: false, reason: check.reason }
  }

  const role: 'candidate' | 'interviewer' =
    booking.mentorId === userId ? 'interviewer' : 'candidate'

  return {
    allowed: true,
    bookingId: booking.id,
    role,
    bookingRef: booking.bookingRef,
  }
}
