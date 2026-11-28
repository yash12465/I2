'use client'

import { Check, TriangleAlert, Upload } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/api'
import { uploadPaymentProof } from '@/lib/supabase/storage'
import { useAuth } from '@/lib/supabase/use-auth'
import type { BookingCheckout } from '@/types'

export function CandidatePaymentCheckout({ bookingId }: { bookingId: string }) {
  const { user, session } = useAuth()
  const [checkout, setCheckout] = useState<BookingCheckout | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [payerReference, setPayerReference] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`
    return headers
  }, [session?.access_token])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(apiUrl(`/bookings/${bookingId}/checkout`), {
        cache: 'no-store',
        headers: authHeaders(),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not load payment checkout.')
        setCheckout(null)
        return
      }
      setCheckout(data.data as BookingCheckout)
    } catch {
      setError('Network error loading checkout.')
    } finally {
      setLoading(false)
    }
  }, [authHeaders, bookingId])

  useEffect(() => {
    load()
  }, [load])

  const submitProof = async () => {
    if (!checkout || !file) {
      setError('Choose a payment screenshot before submitting.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const userId = user?.id || checkout.booking.candidateId
      let proofStoragePath = `demo/${userId}/${bookingId}-${file.name}`
      let proofFileName = file.name
      const proofMimeType = file.type || 'image/png'

      try {
        const uploaded = await uploadPaymentProof(file, userId, bookingId)
        proofStoragePath = uploaded.path
        proofFileName = uploaded.name
      } catch {
        // Demo / missing bucket: still submit a stable path so admin can review the claim.
        proofStoragePath = `local-demo/${userId}/${bookingId}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
      }

      const res = await fetch(apiUrl(`/bookings/${bookingId}/payment-proof`), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          candidateId: userId,
          proofStoragePath,
          proofFileName,
          proofMimeType,
          payerReference: payerReference.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not submit payment proof.')
        return
      }
      setToast('Proof submitted — waiting for admin verification.')
      setFile(null)
      await load()
    } catch {
      setError('Network error while submitting proof.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-8 text-center text-xs text-muted">
        Loading payment checkout…
      </div>
    )
  }

  if (error && !checkout) {
    return (
      <div className="rounded-3xl border border-danger-border bg-danger-soft/40 p-6 text-sm text-danger">
        {error}
      </div>
    )
  }

  if (!checkout) return null

  const { booking, payment, settings, joinAllowed, requiresPayment } = checkout
  const amount = (booking.quotedPricePaise ?? booking.pricePaise) / 100
  const underReview =
    payment?.status === 'under_review' || booking.status === 'payment_under_review'
  const verified = payment?.status === 'verified' || booking.status === 'confirmed'

  return (
    <div className="space-y-6 font-sans">
      {toast && (
        <div className="rounded-2xl bg-success-solid px-4 py-3 text-xs font-semibold text-inverse">
          {toast}
        </div>
      )}

      <div className="rounded-3xl border border-border/90 bg-surface p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-strong">
          Booking {booking.bookingRef}
        </p>
        <h1 className="mt-1 text-xl font-extrabold text-ink">Complete payment</h1>
        <p className="mt-1 text-xs text-muted">
          {booking.serviceName} with {booking.mentorName} · {booking.scheduledDate} at{' '}
          {booking.scheduledTime} IST
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-xs">
          <span className="rounded-full bg-surface-sunken px-3 py-1 font-bold text-ink">
            ₹{amount.toFixed(0)} {booking.currency || 'INR'}
          </span>
          <span className="rounded-full bg-warning-soft px-3 py-1 font-bold uppercase text-warning">
            {booking.status}
          </span>
          {booking.holdExpiresAt && !verified && (
            <span className="rounded-full border border-border px-3 py-1 text-body">
              Hold expires {new Date(booking.holdExpiresAt).toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {!requiresPayment || verified ? (
        <div className="rounded-3xl border border-success-border bg-success-soft/30 p-6">
          <div className="flex items-start gap-3">
            <Check className="mt-0.5 size-5 text-success" />
            <div>
              <h2 className="text-sm font-bold text-ink">
                {verified ? 'Payment verified — booking confirmed' : 'No payment required'}
              </h2>
              <p className="mt-1 text-xs text-body">
                {joinAllowed
                  ? 'You can join the interview room when you are ready.'
                  : 'This booking does not need a UPI transfer.'}
              </p>
              {joinAllowed && (
                <Link
                  href={`/interview/${booking.id}?role=candidate`}
                  className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-xs font-semibold text-inverse"
                >
                  Open interview room
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="rounded-3xl border border-border/90 bg-surface p-6 shadow-sm">
            <h2 className="text-sm font-bold text-ink">Pay via UPI</h2>
            {!settings.isActive || !settings.upiId ? (
              <p className="mt-3 flex items-start gap-2 text-xs text-warning">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                Manual payments are not active yet. An admin must configure and enable the QR
                settings.
              </p>
            ) : (
              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <div className="space-y-2 text-xs text-body">
                  <p>
                    <span className="text-muted">Payee:</span>{' '}
                    <b className="text-ink">{settings.payeeName}</b>
                  </p>
                  <p>
                    <span className="text-muted">UPI ID:</span>{' '}
                    <b className="font-mono text-ink">{settings.upiId}</b>
                  </p>
                  <p>
                    <span className="text-muted">Amount:</span>{' '}
                    <b className="text-ink">₹{amount.toFixed(0)}</b>
                  </p>
                  <p className="text-muted">{settings.instructions}</p>
                </div>
                <div className="flex min-h-48 items-center justify-center rounded-2xl border border-border bg-surface-soft p-4">
                  {settings.qrImageUrl ? (
                    // biome-ignore lint/performance/noImgElement: external admin-provided QR URL
                    <img
                      src={settings.qrImageUrl}
                      alt={`UPI QR for ${settings.payeeName}`}
                      className="max-h-56 max-w-full object-contain"
                    />
                  ) : (
                    <p className="text-center text-xs text-muted">
                      No QR image uploaded. Use the UPI ID above in your payment app.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {underReview ? (
            <div className="rounded-3xl border border-warning-border bg-warning-soft/40 p-6 text-xs text-warning">
              Proof is under admin review
              {payment?.submittedAt
                ? ` (submitted ${new Date(payment.submittedAt).toLocaleString()})`
                : ''}
              . Join stays locked until verification.
            </div>
          ) : (
            <div className="rounded-3xl border border-border/90 bg-surface p-6 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-ink">Upload payment proof</h2>
              {payment?.status === 'rejected' && (
                <p className="rounded-xl bg-danger-soft/50 p-3 text-xs text-danger">
                  Previous proof rejected
                  {payment.reviewNote ? `: ${payment.reviewNote}` : '.'} Upload a clearer
                  screenshot.
                </p>
              )}
              <label className="block text-xs font-semibold text-body">
                UTR / UPI reference (optional)
                <input
                  value={payerReference}
                  onChange={(e) => setPayerReference(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-soft px-3 py-2 text-ink"
                  placeholder="e.g. 123456789012"
                />
              </label>
              <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface-soft px-4 py-6 text-xs text-muted">
                <Upload className="size-5" />
                {file ? file.name : 'Choose screenshot (PNG/JPG/PDF)'}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="sr-only"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
              {error && <p className="text-xs font-semibold text-danger">{error}</p>}
              <button
                type="button"
                disabled={submitting || !settings.isActive}
                onClick={submitProof}
                className="min-h-11 rounded-xl bg-brand px-4 text-xs font-semibold text-inverse disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit for admin review'}
              </button>
            </div>
          )}
        </>
      )}

      <Link href="/app/candidate" className="inline-block text-xs font-semibold text-brand-strong">
        ← Back to candidate dashboard
      </Link>
    </div>
  )
}
