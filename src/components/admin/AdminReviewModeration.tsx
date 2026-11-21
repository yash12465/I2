'use client'

import React, { useState, useEffect } from 'react'
import type { ReviewRecord } from '@/types'

export function AdminReviewModeration() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<'all' | 'flagged' | 'unapproved'>('all')
  const [actionInProgress, setActionInProgress] = useState<string | null>(null)
  const [flagModalReview, setFlagModalReview] = useState<ReviewRecord | null>(null)
  const [flagReasonInput, setFlagReasonInput] = useState('')

  const fetchReviews = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/v1/reviews')
      const json = await res.json()
      if (json.success) {
        setReviews(json.data || [])
      }
    } catch {
      // non-fatal
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReviews()
  }, [])

  const handleModerate = async (reviewId: string, isApproved: boolean, isFlagged: boolean, flagReason?: string) => {
    try {
      setActionInProgress(reviewId)
      const res = await fetch(`/api/v1/reviews/${reviewId}/moderate`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isApproved, isFlagged, flagReason }),
      })
      const json = await res.json()
      if (json.success) {
        setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, ...json.data } : r)))
        if (flagModalReview?.id === reviewId) {
          setFlagModalReview(null)
          setFlagReasonInput('')
        }
      }
    } catch {
      // non-fatal
    } finally {
      setActionInProgress(null)
    }
  }

  const filteredReviews = reviews.filter((r) => {
    if (filter === 'flagged') return r.isFlagged
    if (filter === 'unapproved') return !r.isApproved
    return true
  })

  return (
    <div style={{ padding: '4px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--ink, #0f172a)', margin: 0 }}>
            Public Review Moderation
          </h2>
          <span style={{ fontSize: '12px', color: 'var(--muted, #64748b)' }}>
            Supervise candidate feedback, handle dispute flags, and ensure community guidelines compliance.
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['all', 'flagged', 'unapproved'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                border: filter === mode ? '1px solid var(--brand, #3b82f6)' : '1px solid var(--border, #cbd5e1)',
                background: filter === mode ? 'var(--brand, #3b82f6)' : 'var(--surface, #ffffff)',
                color: filter === mode ? '#ffffff' : 'var(--body, #64748b)',
                cursor: 'pointer',
              }}
            >
              {mode === 'all' ? `All (${reviews.length})` : mode === 'flagged' ? `Flagged (${reviews.filter(r => r.isFlagged).length})` : `Hidden (${reviews.filter(r => !r.isApproved).length})`}
            </button>
          ))}
          <button
            type="button"
            onClick={fetchReviews}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border, #cbd5e1)',
              background: 'var(--surface-soft, #f8fafc)',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {loading && reviews.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: 'var(--muted, #64748b)', fontSize: '13px' }}>
          Loading reviews...
        </div>
      ) : filteredReviews.length === 0 ? (
        <div style={{ padding: '40px 20px', textAlign: 'center', background: 'var(--surface, #ffffff)', borderRadius: '12px', border: '1px solid var(--border, #e2e8f0)' }}>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted, #64748b)' }}>
            No reviews match the selected filter.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredReviews.map((rev) => (
            <div
              key={rev.id}
              style={{
                background: 'var(--surface, #ffffff)',
                border: rev.isFlagged ? '1px solid #f87171' : '1px solid var(--border, #e2e8f0)',
                borderRadius: '12px',
                padding: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink, #0f172a)' }}>
                      {rev.candidateName}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)' }}>
                      → reviewed mentor <b>{rev.mentorId}</b>
                    </span>
                    <span style={{ color: '#f59e0b', fontSize: '14px', fontWeight: 800 }}>
                      {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)} ({rev.rating}.0)
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--muted, #94a3b8)' }}>
                    Session Ref: {rev.bookingId} • ID: {rev.id}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  {rev.isFlagged && (
                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#fef2f2', color: '#b91c1c', fontSize: '11px', fontWeight: 700, border: '1px solid #fecaca' }}>
                      Flagged
                    </span>
                  )}
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: rev.isApproved ? '#f0fdf4' : '#fffbeb',
                      color: rev.isApproved ? '#166534' : '#92400e',
                      fontSize: '11px',
                      fontWeight: 700,
                      border: rev.isApproved ? '1px solid #bbf7d0' : '1px solid #fde68a',
                    }}
                  >
                    {rev.isApproved ? 'Public Approved' : 'Hidden from Public'}
                  </span>
                </div>
              </div>

              <p style={{ margin: '8px 0', fontSize: '13px', color: 'var(--ink, #1e293b)', lineHeight: '1.5' }}>
                "{rev.reviewText}"
              </p>

              {rev.isFlagged && rev.flagReason && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', padding: '6px 10px', fontSize: '11px', color: '#991b1b', marginBottom: '8px' }}>
                  <b>Flag Reason:</b> {rev.flagReason}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                {rev.isApproved ? (
                  <button
                    type="button"
                    disabled={actionInProgress === rev.id}
                    onClick={() => handleModerate(rev.id, false, rev.isFlagged, rev.flagReason || undefined)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid #fca5a5',
                      background: '#fff5f5',
                      color: '#b91c1c',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Hide Review
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={actionInProgress === rev.id}
                    onClick={() => handleModerate(rev.id, true, false)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid #86efac',
                      background: '#f0fdf4',
                      color: '#166534',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Approve Review
                  </button>
                )}

                {!rev.isFlagged ? (
                  <button
                    type="button"
                    onClick={() => setFlagModalReview(rev)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border, #cbd5e1)',
                      background: 'transparent',
                      color: 'var(--body, #64748b)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Flag as Inappropriate
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={actionInProgress === rev.id}
                    onClick={() => handleModerate(rev.id, rev.isApproved, false)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border, #cbd5e1)',
                      background: 'transparent',
                      color: 'var(--body, #64748b)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Clear Flag
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Flag Modal */}
      {flagModalReview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              background: 'var(--surface, #ffffff)',
              borderRadius: '12px',
              padding: '20px',
              maxWidth: '420px',
              width: '100%',
              boxShadow: '0 20px 25px rgba(0,0,0,0.15)',
            }}
          >
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 8px' }}>Flag Review</h3>
            <p style={{ fontSize: '12px', color: 'var(--body, #64748b)', margin: '0 0 12px' }}>
              Specify the rationale for flagging this review (e.g. offensive language, privacy violation, verified no-show).
            </p>
            <textarea
              rows={3}
              value={flagReasonInput}
              onChange={(e) => setFlagReasonInput(e.target.value)}
              placeholder="Reason for flag..."
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border, #cbd5e1)', fontSize: '12px', marginBottom: '14px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setFlagModalReview(null)}
                style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border, #cbd5e1)', background: 'transparent', fontSize: '12px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleModerate(flagModalReview.id, false, true, flagReasonInput || 'Flagged by Admin')}
                style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: '#b91c1c', color: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Submit Flag & Hide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
