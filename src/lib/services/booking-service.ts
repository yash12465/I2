import { initialBookings, BookingRecord } from '../data/mock-db'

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
const slotsStore: MentorSlot[] = [
  {
    id: 'slot-1',
    mentorId: 'usr-mentor-1',
    date: '2026-06-20',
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
    date: '2026-06-20',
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
    date: '2026-06-21',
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
  getBookings: async (userId?: string, role: 'candidate' | 'interviewer' | 'admin' = 'candidate') => {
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
    brief: {
      targetRole: string
      focusArea: string
      notes: string
      consentToShare: boolean
    }
  }) => {
    const newRef = `IS-${Math.floor(2000 + Math.random() * 900)}`
    const booking: BookingRecord = {
      id: `bk-${Date.now()}`,
      bookingRef: newRef,
      candidateId: payload.candidateId,
      candidateName: payload.candidateName,
      mentorId: payload.mentorId,
      mentorName: payload.mentorId === 'usr-mentor-1' ? 'Riya Mehta' : 'Vikramaditya Sharma',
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
    bookingsStore.unshift(booking)

    // Create notification
    notificationsStore.unshift({
      id: `notif-${Date.now()}`,
      userId: payload.candidateId,
      title: 'Interview Booked Successfully',
      message: `Your session ${newRef} has been confirmed for ${payload.scheduledDate} at ${payload.scheduledTime}.`,
      type: 'booking_created',
      bookingId: booking.id,
      isRead: false,
      createdAt: new Date().toISOString(),
    })

    return booking
  },

  rescheduleBooking: async (
    bookingId: string,
    newDate: string,
    newTime: string,
    reason?: string,
    actor = 'candidate'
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

  getMentorAvailability: async (mentorId: string) => {
    const slots = slotsStore
      .filter((s) => s.mentorId === mentorId)
      .map((s) => ({
        ...s,
        isAvailable: !s.isBooked && !s.isBlocked,
        reason: s.isBlocked ? 'Blocked by interviewer' : s.isBooked ? 'Already booked' : 'Available',
      }))

    return {
      slots,
      activeBookingsCount: bookingsStore.filter(
        (b) => b.mentorId === mentorId && b.status === 'confirmed'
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
    }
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
