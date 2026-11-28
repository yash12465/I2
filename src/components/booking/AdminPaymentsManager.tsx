'use client'

import { TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/api'
import { useAuth } from '@/lib/supabase/use-auth'
import type { PaymentRecord, PaymentSettings } from '@/types'

export function AdminPaymentsManager() {
  const { session } = useAuth()
  const [settings, setSettings] = useState<PaymentSettings | null>(null)
  const [queue, setQueue] = useState<PaymentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({})

  const [payeeName, setPayeeName] = useState('InterviewSetu')
  const [upiId, setUpiId] = useState('')
  const [qrImageUrl, setQrImageUrl] = useState('')
  const [instructions, setInstructions] = useState(
    'Pay the quoted amount via UPI, then upload a screenshot of the success screen.',
  )
  const [isActive, setIsActive] = useState(false)

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`
    return headers
  }, [session?.access_token])

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [settingsRes, queueRes] = await Promise.all([
        fetch(apiUrl('/payments/settings'), { cache: 'no-store' }),
        fetch(apiUrl('/payments/queue'), { cache: 'no-store', headers: authHeaders() }),
      ])
      const settingsJson = await settingsRes.json()
      const queueJson = await queueRes.json()

      if (settingsRes.ok && settingsJson.success) {
        const s = settingsJson.data as PaymentSettings
        setSettings(s)
        setPayeeName(s.payeeName || 'InterviewSetu')
        setUpiId(s.upiId || '')
        setQrImageUrl(s.qrImageUrl || '')
        setInstructions(s.instructions || '')
        setIsActive(Boolean(s.isActive))
      }
      if (queueRes.ok && queueJson.success) {
        setQueue(queueJson.data as PaymentRecord[])
      } else if (!queueRes.ok) {
        showToast(queueJson.error || 'Could not load payment queue.', 'error')
      }
    } catch {
      showToast('Network error loading payments.', 'error')
    } finally {
      setLoading(false)
    }
  }, [authHeaders, showToast])

  useEffect(() => {
    load()
  }, [load])

  const saveSettings = async () => {
    setSaving(true)
    try {
      const res = await fetch(apiUrl('/payments/settings'), {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          payeeName,
          upiId,
          qrImageUrl: qrImageUrl.trim() || null,
          instructions,
          isActive,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to save settings.', 'error')
        return
      }
      setSettings(data.data)
      showToast('Payment QR settings saved.')
    } catch {
      showToast('Network error saving settings.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const verify = async (paymentId: string) => {
    setActionLoading(paymentId)
    try {
      const res = await fetch(apiUrl(`/payments/${paymentId}/verify`), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ note: 'Verified manually against UPI proof.' }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        showToast(data.error || 'Verify failed.', 'error')
        return
      }
      showToast('Payment verified — booking confirmed.')
      await load()
    } catch {
      showToast('Network error verifying payment.', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  const reject = async (paymentId: string) => {
    const reason = (rejectReason[paymentId] || '').trim()
    if (!reason) {
      showToast('Enter a rejection reason first.', 'error')
      return
    }
    setActionLoading(paymentId)
    try {
      const res = await fetch(apiUrl(`/payments/${paymentId}/reject`), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ reason }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        showToast(data.error || 'Reject failed.', 'error')
        return
      }
      showToast('Payment rejected — hold restored for resubmission.')
      await load()
    } catch {
      showToast('Network error rejecting payment.', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  const underReview = queue.filter((p) => p.status === 'under_review')
  const other = queue.filter((p) => p.status !== 'under_review')

  return (
    <div className="space-y-6 font-sans">
      {toast && (
        <div
          className={`flex items-center gap-2 rounded-2xl p-3.5 text-xs font-semibold shadow-sm ${
            toast.type === 'success'
              ? 'bg-success-solid text-inverse'
              : 'bg-danger-solid text-inverse'
          }`}
        >
          {toast.type === 'error' && <TriangleAlert size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="border-b border-border pb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-strong">
          Admin · Manual payments
        </span>
        <h1 className="mt-0.5 text-2xl font-extrabold text-ink">QR settings & proof queue</h1>
        <p className="mt-1 text-xs text-muted">
          Configure UPI/QR for candidates. Verify screenshots before confirming paid bookings. No
          live Razorpay.
        </p>
      </div>

      <section className="rounded-3xl border border-border/90 bg-surface p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-sm font-bold text-ink">Payment QR configuration</h2>
          <label className="flex items-center gap-2 text-xs font-semibold text-body">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="size-4"
            />
            Accept manual payments
          </label>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs font-semibold text-body">
            Payee name
            <input
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-surface-soft px-3 py-2 text-ink"
            />
          </label>
          <label className="text-xs font-semibold text-body">
            UPI ID
            <input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-surface-soft px-3 py-2 font-mono text-ink"
              placeholder="merchant@upi"
            />
          </label>
          <label className="text-xs font-semibold text-body md:col-span-2">
            QR image URL
            <input
              value={qrImageUrl}
              onChange={(e) => setQrImageUrl(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-surface-soft px-3 py-2 text-ink"
              placeholder="https://…/qr.png"
            />
          </label>
          <label className="text-xs font-semibold text-body md:col-span-2">
            Instructions shown to candidates
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-xl border border-border bg-surface-soft px-3 py-2 text-ink"
            />
          </label>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={saveSettings}
          className="min-h-11 rounded-xl bg-brand px-4 text-xs font-semibold text-inverse disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save QR settings'}
        </button>
        {settings && !settings.isActive && (
          <p className="text-xs text-warning">
            Settings saved but inactive — candidates cannot submit proof until you enable payments.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-ink">Under review ({underReview.length})</h2>
          <button
            type="button"
            onClick={load}
            className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-body"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="rounded-3xl border border-border bg-surface p-8 text-center text-xs text-muted">
            Loading payment queue…
          </p>
        ) : underReview.length === 0 ? (
          <p className="rounded-3xl border border-border bg-surface p-8 text-center text-xs text-muted">
            No payment proofs waiting for verification.
          </p>
        ) : (
          underReview.map((p) => (
            <div
              key={p.id}
              className="rounded-3xl border border-border/90 bg-surface p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-bold text-body">{p.id}</span>
                <span className="rounded-full bg-warning-soft px-2 py-0.5 font-bold uppercase text-warning">
                  {p.status}
                </span>
                <span className="font-bold text-ink">₹{(p.amountPaise / 100).toFixed(0)}</span>
                <span className="text-muted">booking {p.bookingId}</span>
              </div>
              <p className="text-xs text-body">
                Proof path: <span className="font-mono text-ink">{p.proofStoragePath || '—'}</span>
              </p>
              {p.payerReference && (
                <p className="text-xs text-body">
                  UTR: <b className="text-ink">{p.payerReference}</b>
                </p>
              )}
              <input
                value={rejectReason[p.id] || ''}
                onChange={(e) => setRejectReason((prev) => ({ ...prev, [p.id]: e.target.value }))}
                placeholder="Rejection reason (required to reject)"
                className="w-full rounded-xl border border-border bg-surface-soft px-3 py-2 text-xs text-ink"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={actionLoading === p.id}
                  onClick={() => verify(p.id)}
                  className="min-h-11 rounded-xl bg-success-solid px-4 text-xs font-semibold text-inverse disabled:opacity-50"
                >
                  Verify & confirm booking
                </button>
                <button
                  type="button"
                  disabled={actionLoading === p.id}
                  onClick={() => reject(p.id)}
                  className="min-h-11 rounded-xl border border-danger-border px-4 text-xs font-semibold text-danger disabled:opacity-50"
                >
                  Reject proof
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {other.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-ink">Other payment records</h2>
          <div className="overflow-x-auto rounded-3xl border border-border bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-soft text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Booking</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {other.map((p) => (
                  <tr key={p.id} className="border-b border-border/70">
                    <td className="px-4 py-3 font-mono">{p.id}</td>
                    <td className="px-4 py-3">{p.bookingId}</td>
                    <td className="px-4 py-3 font-bold">₹{(p.amountPaise / 100).toFixed(0)}</td>
                    <td className="px-4 py-3 uppercase">{p.status}</td>
                    <td className="px-4 py-3 text-muted">{p.reviewNote || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
