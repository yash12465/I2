import { api, apiUrl } from './api'

export type LiveBooking = {
  id: string
  bookingRef: string
  candidateId: string
  candidateName: string
  mentorId: string
  mentorName: string
  trackTitle: string
  serviceName: string
  scheduledDate: string
  scheduledTime: string
  durationMinutes: number
  status: string
  pricePaise: number
  platformFeePaise: number
}

export type RubricScore = {
  dimension: string
  score: number
  maxScore: number
  feedback: string
}

export type QuestionBreakdown = {
  questionNumber: number
  questionText: string
  candidateAnswer: string
  score: number
  critique: string
  suggestion: string
}

export type PracticeReportBody = {
  summary: string
  strengths: string[]
  improvementOpportunities: string[]
  rubricScores: RubricScore[]
  questionBreakdowns: QuestionBreakdown[]
}

export type PracticeReport = {
  sessionId: string
  trackTitle: string
  mode: string
  topic?: string
  durationMinutes: number
  scoreOverall?: number
  completedAt?: string
  createdAt?: string
  report?: PracticeReportBody
}

export type PracticeSession = PracticeReport & {
  id?: string
  status?: string
}

export type AppNotification = {
  id: string
  title: string
  message: string
  createdAt?: string
  isRead?: boolean
}

export function rupees(paise: number): string {
  return `₹${Math.round((paise || 0) / 100).toLocaleString('en-IN')}`
}

export function formatWhen(date: string, time?: string): string {
  if (!date) return 'Date to be confirmed'
  const parsed = new Date(`${date}T${time || '00:00'}:00`)
  if (Number.isNaN(parsed.getTime())) return [date, time].filter(Boolean).join(' · ')
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: time ? 'numeric' : undefined,
    minute: time ? '2-digit' : undefined,
  })
}

type ScheduledBooking = {
  scheduledDate: string
  scheduledTime?: string
  startUtc?: string
  endUtc?: string
  durationMinutes?: number
  status?: string
}

export function bookingStartTimestamp(booking: ScheduledBooking): number | null {
  const utcStart = booking.startUtc ? Date.parse(booking.startUtc) : Number.NaN
  if (Number.isFinite(utcStart)) return utcStart

  if (!/^\d{4}-\d{2}-\d{2}$/.test(booking.scheduledDate)) return null
  const time = booking.scheduledTime || '00:00'
  if (!/^\d{2}:\d{2}$/.test(time)) return null

  // Booking slots use Asia/Kolkata when no UTC timestamp is available.
  const start = Date.parse(`${booking.scheduledDate}T${time}:00+05:30`)
  return Number.isFinite(start) ? start : null
}

export function isBookingUpcoming(booking: ScheduledBooking, now = Date.now()): boolean {
  const start = bookingStartTimestamp(booking)
  if (start === null) return false
  if (start > now) return true
  if (booking.status !== 'in_progress') return false

  const utcEnd = booking.endUtc ? Date.parse(booking.endUtc) : Number.NaN
  const end = Number.isFinite(utcEnd) ? utcEnd : start + (booking.durationMinutes || 0) * 60_000
  return end > now
}

export async function loadBookings(role: string, userId: string): Promise<LiveBooking[]> {
  try {
    const data = await api<LiveBooking[]>(
      `/bookings?role=${encodeURIComponent(role)}&userId=${encodeURIComponent(userId)}`,
    )
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export async function loadPractice(candidateId: string): Promise<PracticeSession[]> {
  try {
    const data = await api<PracticeSession[]>(
      `/interviews?candidateId=${encodeURIComponent(candidateId)}`,
    )
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export async function loadNotifications(userId: string): Promise<AppNotification[]> {
  try {
    const data = await api<AppNotification[]>(`/notifications?userId=${encodeURIComponent(userId)}`)
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export async function loadJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(apiUrl(path), { cache: 'no-store' })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}
