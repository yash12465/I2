'use client'

import React, { useState } from 'react'
import type { BookingRecord, CandidateScorecard } from '@/types'

export function InterviewerScorecardModal({
  isOpen,
  onClose,
  booking,
  onScorecardSubmitted,
}: {
  isOpen: boolean
  onClose: () => void
  booking: BookingRecord | null
  onScorecardSubmitted?: (scorecard: CandidateScorecard) => void
}) {
  const [overallScore, setOverallScore] = useState(82)
  const [recommendation, setRecommendation] = useState<'strong_hire' | 'hire' | 'weak_hire' | 'no_hire'>('hire')
  const [domainKnowledge, setDomainKnowledge] = useState(8)
  const [problemSolving, setProblemSolving] = useState(8)
  const [communication, setCommunication] = useState(8)
  const [cultureFit, setCultureFit] = useState(9)
  const [strengths, setStrengths] = useState('')
  const [improvementAreas, setImprovementAreas] = useState('')
  const [suggestedNextPractice, setSuggestedNextPractice] = useState('')
  const [detailedNotes, setDetailedNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  if (!isOpen || !booking) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!strengths.trim() || !improvementAreas.trim()) {
      setError('Please provide candidate strengths and improvement areas.')
      return
    }

    try {
      setIsSubmitting(true)
      setError(null)
      const res = await fetch(`/api/v1/bookings/${booking.id}/scorecard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mentorId: booking.mentorId,
          overallScore,
          hireRecommendation: recommendation,
          strengths: strengths.trim(),
          improvementAreas: improvementAreas.trim(),
          suggestedNextPractice: suggestedNextPractice.trim(),
          rubrics: {
            domainKnowledge,
            problemSolving,
            communication,
            cultureFit,
          },
          detailedNotes: detailedNotes.trim(),
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to submit scorecard.')
      }

      setSuccess(true)
      if (onScorecardSubmitted) onScorecardSubmitted(json.data)
      setTimeout(() => {
        setSuccess(false)
        onClose()
      }, 1500)
    } catch (err: any) {
      setError(err.message || 'An error occurred.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderSlider = (
    label: string,
    val: number,
    setVal: (v: number) => void
  ) => (
    <div style={{ marginBottom: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink, #0f172a)' }}>
          {label}
        </span>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--brand-strong, #2563eb)' }}>
          {val} / 10
        </span>
      </div>
      <input
        type="range"
        min={1}
        max={10}
        value={val}
        onChange={(e) => setVal(Number(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--brand, #3b82f6)', cursor: 'pointer' }}
      />
    </div>
  )

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          background: 'var(--surface, #ffffff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '640px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '24px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--brand-strong, #3b82f6)' }}>
              CANDIDATE ASSESSMENT SCORECARD
            </span>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--ink, #0f172a)', margin: '4px 0 0' }}>
              Grade Candidate: {booking.candidateName}
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--body, #64748b)', margin: '4px 0 0' }}>
              Track: {booking.trackTitle} • Session Ref: {booking.bookingRef}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: 'var(--muted, #94a3b8)',
            }}
          >
            ✕
          </button>
        </div>

        {success ? (
          <div
            style={{
              padding: '24px',
              textAlign: 'center',
              background: '#ecfdf5',
              borderRadius: '12px',
              border: '1px solid #10b981',
              color: '#065f46',
            }}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>✓</div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 4px' }}>Scorecard Finalized & Sent!</h3>
            <p style={{ fontSize: '13px', margin: 0 }}>
              Session marked completed and candidate notified of their assessment breakdown.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #f87171',
                  color: '#991b1b',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  marginBottom: '16px',
                }}
              >
                {error}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--ink, #0f172a)', marginBottom: '4px' }}>
                  Overall Score: <b>{overallScore} / 100</b>
                </label>
                <input
                  type="range"
                  min={40}
                  max={100}
                  value={overallScore}
                  onChange={(e) => setOverallScore(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--brand, #3b82f6)' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--ink, #0f172a)', marginBottom: '4px' }}>
                  Hiring Recommendation
                </label>
                <select
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value as any)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border, #cbd5e1)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  <option value="strong_hire">Strong Hire (Top 10%)</option>
                  <option value="hire">Hire (Meets Expectations)</option>
                  <option value="weak_hire">Weak Hire (Borderline)</option>
                  <option value="no_hire">No Hire (Needs Significant Prep)</option>
                </select>
              </div>
            </div>

            <div style={{ background: 'var(--surface-soft, #f8fafc)', padding: '14px', borderRadius: '12px', marginBottom: '16px', border: '1px solid var(--border, #e2e8f0)' }}>
              <span style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--muted, #64748b)', marginBottom: '10px', textTransform: 'uppercase' }}>
                Structured Evaluation Rubric (1 - 10)
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                {renderSlider('Domain & Technical Knowledge', domainKnowledge, setDomainKnowledge)}
                {renderSlider('Problem Solving & Architecture', problemSolving, setProblemSolving)}
                {renderSlider('Communication & Articulation', communication, setCommunication)}
                {renderSlider('Culture, Curiosity & Ownership', cultureFit, setCultureFit)}
              </div>
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--ink, #0f172a)', marginBottom: '4px' }}>
                Key Strengths & Highlights *
              </label>
              <textarea
                rows={2}
                value={strengths}
                onChange={(e) => setStrengths(e.target.value)}
                placeholder="What did the candidate do exceptionally well? (e.g. Clean decomposition, fast problem formulation)"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border, #cbd5e1)', fontSize: '12px' }}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--ink, #0f172a)', marginBottom: '4px' }}>
                Areas for Growth & Improvement *
              </label>
              <textarea
                rows={2}
                value={improvementAreas}
                onChange={(e) => setImprovementAreas(e.target.value)}
                placeholder="Where should the candidate focus their preparation before their live interview?"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border, #cbd5e1)', fontSize: '12px' }}
              />
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--ink, #0f172a)', marginBottom: '4px' }}>
                Recommended Follow-up Practice / Academy Lesson
              </label>
              <input
                type="text"
                value={suggestedNextPractice}
                onChange={(e) => setSuggestedNextPractice(e.target.value)}
                placeholder="e.g. Practise explaining cache invalidation trade-offs; STAR technique for conflict resolution"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border, #cbd5e1)', fontSize: '12px' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border, #cbd5e1)',
                  background: 'transparent',
                  color: 'var(--body, #64748b)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '8px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'var(--brand, #3b82f6)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting ? 0.7 : 1,
                }}
              >
                {isSubmitting ? 'Finalizing...' : 'Submit Scorecard & Mark Completed'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
