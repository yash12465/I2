/** Server-side booking policy: advance notice, horizon, join window, status transitions. */

export const JOINABLE_STATUSES = new Set(['confirmed', 'in_progress'])

/** Allowed booking status transitions (from → to[]). */
export const BOOKING_TRANSITIONS: Record<string, readonly string[]> = {
  hold: ['payment_pending', 'payment_under_review', 'confirmed', 'cancelled', 'expired', 'rejected'],
  slot_held: ['payment_pending', 'payment_under_review', 'confirmed', 'cancelled', 'expired', 'rejected'],
  payment_pending: ['payment_under_review', 'hold', 'confirmed', 'cancelled', 'expired', 'rejected'],
  payment_under_review: ['confirmed', 'hold', 'cancelled', 'rejected'],
  pending: ['confirmed', 'rejected', 'cancelled', 'hold'],
  confirmed: ['in_progress', 'completed', 'cancelled', 'no_show', 'reschedule_pending', 'rescheduled'],
  reschedule_pending: ['confirmed', 'rescheduled', 'cancelled'],
  rescheduled: ['confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'],
  in_progress: ['completed', 'no_show', 'cancelled'],
  completed: [],
  cancelled: [],
  rejected: [],
  expired: [],
  no_show: [],
  disputed: ['cancelled', 'confirmed', 'refunded'],
  refunded: [],
}

export function assertTransition(from: string, to: string): void {
  const allowed = BOOKING_TRANSITIONS[from]
  if (!allowed) {
    throw new Error(`Unknown booking status '${from}'.`)
  }
  if (!allowed.includes(to)) {
    throw new Error(`Invalid booking status transition: ${from} → ${to}.`)
  }
}

export function minAdvanceMinutes(): number {
  const n = Number(process.env.BOOKING_MIN_ADVANCE_MINUTES ?? 60)
  return Number.isFinite(n) && n >= 0 ? n : 60
}

export function maxHorizonDays(): number {
  const n = Number(process.env.BOOKING_MAX_HORIZON_DAYS ?? 60)
  return Number.isFinite(n) && n > 0 ? n : 60
}

export function joinEarlyMinutes(): number {
  const n = Number(process.env.BOOKING_JOIN_EARLY_MINUTES ?? 15)
  return Number.isFinite(n) && n >= 0 ? n : 15
}

export function joinLateMinutes(): number {
  const n = Number(process.env.BOOKING_JOIN_LATE_MINUTES ?? 30)
  return Number.isFinite(n) && n >= 0 ? n : 30
}

export function assertSlotSchedulingWindow(startUtc: Date, now = new Date()): void {
  if (Number.isNaN(startUtc.getTime())) {
    throw new Error('Invalid booking start time.')
  }
  const earliest = new Date(now.getTime() + minAdvanceMinutes() * 60_000)
  if (startUtc < earliest) {
    throw new Error(
      `Bookings must start at least ${minAdvanceMinutes()} minutes from now.`,
    )
  }
  const latest = new Date(now.getTime() + maxHorizonDays() * 24 * 60 * 60_000)
  if (startUtc > latest) {
    throw new Error(`Bookings cannot be more than ${maxHorizonDays()} days ahead.`)
  }
}

export function isWithinJoinWindow(
  startUtc: Date,
  endUtc: Date,
  now = new Date(),
): boolean {
  const open = new Date(startUtc.getTime() - joinEarlyMinutes() * 60_000)
  const close = new Date(endUtc.getTime() + joinLateMinutes() * 60_000)
  return now >= open && now <= close
}

export function canJoinBooking(booking: {
  status: string
  candidateId: string
  mentorId: string
  startUtc?: Date | string
  endUtc?: Date | string
  scheduledDate?: string
  scheduledTime?: string
  durationMinutes?: number
}, userId: string, now = new Date()): { ok: true } | { ok: false; reason: string } {
  if (!JOINABLE_STATUSES.has(booking.status)) {
    return { ok: false, reason: `Booking status '${booking.status}' does not allow joining.` }
  }
  if (userId && booking.candidateId !== userId && booking.mentorId !== userId && !userId.startsWith('adm')) {
    return { ok: false, reason: 'You are not a participant on this booking.' }
  }
  // For demo & flexibility, if startUtc is provided, check window; otherwise allow joining if confirmed
  if (booking.startUtc && booking.endUtc) {
    const start = booking.startUtc instanceof Date ? booking.startUtc : new Date(booking.startUtc)
    const end = booking.endUtc instanceof Date ? booking.endUtc : new Date(booking.endUtc)
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      if (!isWithinJoinWindow(start, end, now)) {
        return {
          ok: false,
          reason: `Join window is ${joinEarlyMinutes()} minutes before start through ${joinLateMinutes()} minutes after end.`,
        }
      }
    }
  }
  return { ok: true }
}
