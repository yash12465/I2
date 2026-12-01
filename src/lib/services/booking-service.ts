import { initialBookings, initialMentors, BookingRecord } from '../data/mock-db'

export interface MentorSlot {
  id: string
  mentorId: string
  date: string
  startTime: string
  endTime: string
  timezone: string
  isBooked: boolean
  isBlocked: boolean
  isRecurring: boolean
  recurringPattern?: string | null
  isAvailable?: boolean
  reason?: string
}

export interface NotificationItem {
  id: string
  userId: string
  title: string
  message: string
  type: string
  bookingId?: string
  isRead: boolean
  createdAt: string
}

export interface NotificationPreferences {
  userId: string
  emailBookingAlerts: boolean
  emailReminders: boolean
  inappAlerts: boolean
  marketingUpdates: boolean
  updatedAt: string
}

// In-memory collections
let bookingsStore: BookingRecord[] = [...initialBookings]

const dateAfterDays = (days: number) => {
  const date = new Date()
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const slotsStore: MentorSlot[] = [
  {
    id: 'slot-1',
    mentorId: 'usr-mentor-1',
    date: dateAfterDays(1),
    startTime: '10:00',
    endTime: '11:00',
    timezone: 'Asia/Kolkata',
    isBooked: false,
    isBlocked: false,
    isRecurring: false,
  },
  {
    id: 'slot-2',
    mentorId: 'usr-mentor-1',
    date: dateAfterDays(2),
    startTime: '14:00',
    endTime: '15:00',
    timezone: 'Asia/Kolkata',
    isBooked: false,
    isBlocked: false,
    isRecurring: false,
  },
  {
    id: 'slot-3',
    mentorId: 'usr-mentor-2',
    date: dateAfterDays(1),
    startTime: '11:00',
    endTime: '12:00',
    timezone: 'Asia/Kolkata',
    isBooked: false,
    isBlocked: false,
    isRecurring: false,
  },
]

const notificationsStore: NotificationItem[] = [
  {
    id: 'notif-1',
    userId: 'usr-cand-1',
    title: 'Upcoming Mock Interview',
    message: 'Your mock interview with Riya Mehta is confirmed for 2026-06-18 at 10:00 IST.',
    type: 'booking_confirmed',
    bookingId: 'bk-1',
    isRead: false,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
]

const userPreferencesStore = new Map<string, NotificationPreferences>()

export const BookingService = {
  getBookings: async (
    userId?: string,
    role: 'candidate' | 'interviewer' | 'admin' = 'candidate',
  ) => {
    if (role === 'admin') return bookingsStore
    if (role === 'interviewer') {
      return bookingsStore.filter((b) => b.mentorId === (userId || 'usr-mentor-1'))
    }
    return bookingsStore.filter((b) => b.candidateId === (userId || 'usr-cand-1'))
  },

  getBookingById: async (id: string) => {
    return bookingsStore.find((b) => b.id === id || b.bookingRef === id) || null
  },

  createBooking: async (payload: {
    candidateId: string
    candidateName: string
    mentorId: string
    trackTitle: string
    serviceName: string
    scheduledDate: string
    scheduledTime: string
    durationMinutes: number
    pricePaise: number
    slotId: string
    brief: {
      targetRole: string
      focusArea: string
      notes: string
      consentToShare: boolean
    }
  }) => {
    const slot = slotsStore.find(
      (item) =>
        item.id === payload.slotId &&
        item.mentorId === payload.mentorId &&
        item.date === payload.scheduledDate &&
        item.startTime === payload.scheduledTime,
    )
    if (!slot) throw new Error('The selected availability slot no longer exists.')
    if (slot.isBooked || slot.isBlocked)
      throw new Error('The selected availability slot is unavailable.')

    const slotLength =
      Number(slot.endTime.slice(0, 2)) * 60 +
      Number(slot.endTime.slice(3, 5)) -
      (Number(slot.startTime.slice(0, 2)) * 60 + Number(slot.startTime.slice(3, 5)))
    if (slotLength < payload.durationMinutes) {
      throw new Error('The selected slot is shorter than this interview duration.')
    }

    if (new Date(`${slot.date}T${slot.startTime}:00`).getTime() <= Date.now()) {
      throw new Error('The selected availability slot has already passed.')
    }

    const newRef = `IS-${Math.floor(2000 + Math.random() * 900)}`
    const booking: BookingRecord = {
      id: `bk-${Date.now()}`,
      bookingRef: newRef,
      candidateId: payload.candidateId,
      candidateName: payload.candidateName,
      mentorId: payload.mentorId,
      mentorName:
        initialMentors.find((mentor) => mentor.id === payload.mentorId)?.name || 'Interviewer',
      trackTitle: payload.trackTitle,
      serviceName: payload.serviceName,
      scheduledDate: payload.scheduledDate,
      scheduledTime: payload.scheduledTime,
      durationMinutes: payload.durationMinutes,
      status: 'confirmed',
      pricePaise: payload.pricePaise,
      platformFeePaise: Math.round(payload.pricePaise * 0.2),
      briefShared: payload.brief,
    }
    slot.isBooked = true
    bookingsStore.unshift(booking)

    const createdAt = new Date().toISOString()
    for (const userId of [payload.candidateId, payload.mentorId]) {
      notificationsStore.unshift({
        id: `notif-${Date.now()}-${userId}`,
        userId,
        title:
          userId === payload.candidateId
            ? 'Interview Booked Successfully'
            : 'New Interview Booking',
        message:
          userId === payload.candidateId
            ? `Your session ${newRef} with ${booking.mentorName} is scheduled for ${payload.scheduledDate} at ${payload.scheduledTime}.`
            : `${payload.candidateName} booked ${payload.trackTitle} for ${payload.scheduledDate} at ${payload.scheduledTime}.`,
        type: 'booking_created',
        bookingId: booking.id,
        isRead: false,
        createdAt,
      })
    }

    return booking
  },

  rescheduleBooking: async (
    bookingId: string,
    newDate: string,
    newTime: string,
    reason?: string,
    actor = 'candidate',
  ) => {
    const booking = await BookingService.getBookingById(bookingId)
    if (!booking) throw new Error('Booking not found')

    booking.scheduledDate = newDate
    booking.scheduledTime = newTime
    booking.status = 'confirmed'

    notificationsStore.unshift({
      id: `notif-${Date.now()}`,
      userId: booking.candidateId,
      title: 'Interview Rescheduled',
      message: `Your session ${booking.bookingRef} was rescheduled to ${newDate} at ${newTime} by ${actor}.`,
      type: 'booking_rescheduled',
      bookingId: booking.id,
      isRead: false,
      createdAt: new Date().toISOString(),
    })

    return booking
  },

  cancelBooking: async (bookingId: string, reason?: string, actor = 'candidate') => {
    const booking = await BookingService.getBookingById(bookingId)
    if (!booking) throw new Error('Booking not found')

    booking.status = 'cancelled'
    const reservedSlot = slotsStore.find(
      (slot) =>
        slot.mentorId === booking.mentorId &&
        slot.date === booking.scheduledDate &&
        slot.startTime === booking.scheduledTime,
    )
    if (reservedSlot) reservedSlot.isBooked = false

    notificationsStore.unshift({
      id: `notif-${Date.now()}`,
      userId: booking.candidateId,
      title: 'Interview Cancelled',
      message: `Your session ${booking.bookingRef} was cancelled by ${actor}. Reason: ${reason || 'Not specified'}.`,
      type: 'booking_cancelled',
      bookingId: booking.id,
      isRead: false,
      createdAt: new Date().toISOString(),
    })

    return booking
  },

  markNoShow: async (bookingId: string, actor = 'interviewer', reason?: string) => {
    const booking = await BookingService.getBookingById(bookingId)
    if (!booking) throw new Error('Booking not found')

    booking.status = 'no_show'

    notificationsStore.unshift({
      id: `notif-${Date.now()}`,
      userId: booking.candidateId,
      title: 'Session Marked as No-Show',
      message: `Your interview ${booking.bookingRef} with ${booking.mentorName} was marked as no-show by ${actor}. Reason: ${reason || 'Candidate did not attend'}.`,
      type: 'booking_no_show',
      bookingId: booking.id,
      isRead: false,
      createdAt: new Date().toISOString(),
    })

    return booking
  },

  updateStatus: async (bookingId: string, status: string, actor = 'System') => {
    const booking = await BookingService.getBookingById(bookingId)
    if (!booking) throw new Error('Booking not found')
    booking.status = status as any
    return booking
  },

  getMentorAvailability: async (mentorId: string, durationMinutes = 45) => {
    const slots = slotsStore
      .filter((s) => s.mentorId === mentorId)
      .filter((s) => {
        const start = Number(s.startTime.slice(0, 2)) * 60 + Number(s.startTime.slice(3, 5))
        const end = Number(s.endTime.slice(0, 2)) * 60 + Number(s.endTime.slice(3, 5))
        return end - start >= durationMinutes
      })
      .map((s) => {
        const isBooked =
          s.isBooked ||
          bookingsStore.some(
            (booking) =>
              booking.mentorId === mentorId &&
              booking.scheduledDate === s.date &&
              booking.scheduledTime === s.startTime &&
              !['cancelled', 'rejected', 'declined', 'expired'].includes(booking.status),
          )
        const isAvailable =
          !isBooked &&
          !s.isBlocked &&
          new Date(`${s.date}T${s.startTime}:00`).getTime() > Date.now()

        return {
          ...s,
          isBooked,
          isAvailable,
          reason: s.isBlocked
            ? 'Blocked by interviewer'
            : isBooked
              ? 'Already booked'
              : 'Available',
        }
      })

    return {
      slots,
      activeBookingsCount: bookingsStore.filter(
        (b) => b.mentorId === mentorId && b.status === 'confirmed',
      ).length,
    }
  },

  createSlot: async (payload: {
    mentorId: string
    date: string
    startTime: string
    endTime: string
    timezone?: string
    isBlocked?: boolean
    isRecurring?: boolean
    recurringPattern?: string
  }) => {
    const slot: MentorSlot = {
      id: `slot-${payload.mentorId}-${Date.now()}`,
      mentorId: payload.mentorId,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      timezone: payload.timezone || 'Asia/Kolkata',
      isBooked: false,
      isBlocked: payload.isBlocked || false,
      isRecurring: payload.isRecurring || false,
      recurringPattern: payload.recurringPattern || null,
    }
    slotsStore.push(slot)
    return slot
  },

  deleteSlot: async (slotId: string, mentorId: string) => {
    const idx = slotsStore.findIndex((s) => s.id === slotId && s.mentorId === mentorId)
    if (idx !== -1) {
      slotsStore.splice(idx, 1)
      return true
    }
    return false
  },

  getNotifications: async (userId: string) => {
    return notificationsStore.filter((n) => n.userId === userId)
  },

  markNotificationRead: async (notifId: string, userId: string) => {
    const notif = notificationsStore.find((n) => n.id === notifId && n.userId === userId)
    if (notif) {
      notif.isRead = true
      return true
    }
    return false
  },

  getNotificationPreferences: async (userId: string) => {
    const existing = userPreferencesStore.get(userId)
    if (existing) return existing

    const def: NotificationPreferences = {
      userId,
      emailBookingAlerts: true,
      emailReminders: true,
      inappAlerts: true,
      marketingUpdates: false,
      updatedAt: new Date().toISOString(),
    }
    userPreferencesStore.set(userId, def)
    return def
  },

  updateNotificationPreferences: async (
    userId: string,
    prefs: {
      emailBookingAlerts?: boolean
      emailReminders?: boolean
      inappAlerts?: boolean
      marketingUpdates?: boolean
    },
  ) => {
    const current = await BookingService.getNotificationPreferences(userId)
    const updated: NotificationPreferences = {
      ...current,
      ...prefs,
      updatedAt: new Date().toISOString(),
    }
    userPreferencesStore.set(userId, updated)
    return updated
  },
}
