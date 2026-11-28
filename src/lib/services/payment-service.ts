import { BookingService } from './booking-service'
import type { PaymentSettings, PaymentRecord, BookingCheckout } from '@/types'

let paymentSettingsStore: PaymentSettings = {
  payeeName: 'InterviewSetu Platform',
  upiId: 'interviewsetu@okhdfcbank',
  qrImageUrl: '/images/upi-qr-sample.png',
  instructions:
    '1. Scan UPI QR or pay to UPI ID.\n2. Upload receipt or screenshot.\n3. Enter 12-digit UPI / UTR transaction reference.\n4. Admin will verify and activate your session room.',
  isActive: true,
  updatedAt: new Date().toISOString(),
  updatedBy: 'system',
}

const paymentsStore: PaymentRecord[] = [
  {
    id: 'pay-demo-1',
    bookingId: 'bk-2048',
    amountPaise: 119900,
    currency: 'INR',
    status: 'under_review',
    proofStoragePath: 'receipts/bk-2048-upi-proof.jpg',
    proofFileName: 'upi_payment_screenshot.jpg',
    proofMimeType: 'image/jpeg',
    payerReference: '428910283419',
    submittedAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    reviewedAt: new Date(Date.now() - 3600000 * 47).toISOString(),
    reviewedBy: 'Super Admin',
    reviewNote: 'Verified against bank ledger statement.',
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 47).toISOString(),
  },
]

export const PaymentService = {
  getSettings: async (): Promise<PaymentSettings> => {
    return { ...paymentSettingsStore }
  },

  updateSettings: async (updates: Partial<PaymentSettings>): Promise<PaymentSettings> => {
    paymentSettingsStore = {
      ...paymentSettingsStore,
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    return { ...paymentSettingsStore }
  },

  getPaymentById: async (id: string): Promise<PaymentRecord | null> => {
    return paymentsStore.find((p) => p.id === id) || null
  },

  getPaymentByBookingId: async (bookingId: string): Promise<PaymentRecord | null> => {
    return (
      paymentsStore.find(
        (p) => p.bookingId === bookingId || p.bookingId.toLowerCase() === bookingId.toLowerCase()
      ) || null
    )
  },

  listQueue: async (statusFilter?: string) => {
    const filtered = statusFilter && statusFilter !== 'All'
      ? paymentsStore.filter((p) => p.status === statusFilter)
      : paymentsStore

    return await Promise.all(
      filtered.map(async (p) => {
        const booking = await BookingService.getBookingById(p.bookingId)
        return {
          ...p,
          booking: booking || null,
        }
      })
    )
  },

  getCheckout: async (bookingId: string, candidateId?: string): Promise<BookingCheckout> => {
    const booking = await BookingService.getBookingById(bookingId)
    if (!booking) {
      throw new Error(`Booking '${bookingId}' not found.`)
    }
    if (candidateId && booking.candidateId !== candidateId && !candidateId.startsWith('adm')) {
      throw Object.assign(new Error('FORBIDDEN'), { code: 'FORBIDDEN' })
    }

    const settings = await PaymentService.getSettings()
    let payment = await PaymentService.getPaymentByBookingId(booking.id)

    if (!payment && booking.pricePaise > 0) {
      payment = {
        id: `pay-${Date.now()}`,
        bookingId: booking.id,
        amountPaise: booking.pricePaise,
        currency: 'INR',
        status: 'awaiting_payment',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      paymentsStore.push(payment)
    }

    return {
      booking: booking as any,
      payment,
      settings,
      joinAllowed: booking.status === 'confirmed' || booking.status === 'in_progress',
      requiresPayment: (booking.pricePaise || 0) > 0,
    }
  },

  submitProof: async (input: {
    bookingId: string
    candidateId: string
    proofStoragePath: string
    proofFileName?: string
    proofMimeType?: string
    payerReference?: string
  }): Promise<PaymentRecord> => {
    const booking = await BookingService.getBookingById(input.bookingId)
    if (!booking) throw new Error('Booking not found')

    let payment = await PaymentService.getPaymentByBookingId(booking.id)
    const now = new Date().toISOString()

    if (!payment) {
      payment = {
        id: `pay-${Date.now()}`,
        bookingId: booking.id,
        amountPaise: booking.pricePaise || 0,
        currency: 'INR',
        status: 'under_review',
        proofStoragePath: input.proofStoragePath,
        proofFileName: input.proofFileName,
        proofMimeType: input.proofMimeType,
        payerReference: input.payerReference,
        submittedAt: now,
        createdAt: now,
        updatedAt: now,
      }
      paymentsStore.unshift(payment)
    } else {
      payment.status = 'under_review'
      payment.proofStoragePath = input.proofStoragePath
      payment.proofFileName = input.proofFileName
      payment.proofMimeType = input.proofMimeType
      payment.payerReference = input.payerReference
      payment.submittedAt = now
      payment.updatedAt = now
    }

    booking.status = 'payment_under_review' as any
    return payment
  },

  verifyPayment: async (paymentId: string, adminId: string, note?: string) => {
    const payment = await PaymentService.getPaymentById(paymentId)
    if (!payment) throw new Error(`Payment '${paymentId}' not found.`)

    const now = new Date().toISOString()
    payment.status = 'verified'
    payment.reviewedAt = now
    payment.reviewedBy = adminId || 'Super Admin'
    payment.reviewNote = note || 'Verified manually against UPI proof.'
    payment.updatedAt = now

    const booking = await BookingService.getBookingById(payment.bookingId)
    if (booking) {
      booking.status = 'confirmed'
    }

    return payment
  },

  rejectPayment: async (paymentId: string, adminId: string, note: string) => {
    const payment = await PaymentService.getPaymentById(paymentId)
    if (!payment) throw new Error(`Payment '${paymentId}' not found.`)

    const now = new Date().toISOString()
    payment.status = 'rejected'
    payment.reviewedAt = now
    payment.reviewedBy = adminId || 'Super Admin'
    payment.reviewNote = note || 'Payment proof rejected. Please upload valid proof.'
    payment.updatedAt = now

    const booking = await BookingService.getBookingById(payment.bookingId)
    if (booking) {
      booking.status = 'slot_held' as any
    }

    return payment
  },
}
