'use client'

import React from 'react'
import type { BookingRecord, CandidateScorecard } from '@/types'

export function ScorecardViewModal({
  isOpen,
  onClose,
  booking,
}: {
  isOpen: boolean
  onClose: () => void
  booking: BookingRecord | null
}) {
  if (!isOpen || !booking) return null

  const scorecard = (booking.feedback as any)?.scorecard as CandidateScorecard | undefined

  const recommendationConfig: Record<string, { label: string; bg: string; text: string; border: string }> = {
    strong_hire: { label: 'Strong Hire', bg: '#ecfdf5', text: '#065f46', border: '#a7f3d0' },
    hire: { label: 'Hire', bg: '#eff6ff', text: '#1e40af', border: '#bfdbfe' },
    weak_hire: { label: 'Borderline / Weak Hire', bg: '#fffbeb', text: '#92400e', border: '#fde68a' },
    no_hire: { label: 'No Hire', bg: '#fef2f2', text: '#991b1b', border: '#fecaca' },
  }

  const rec = scorecard?.hireRecommendation
    ? recommendationConfig[scorecard.hireRecommendation] || recommendationConfig.hire
    : null

  const rubrics = scorecard?.rubrics || {
    domainKnowledge: 8,
    problemSolving: 8,
    communication: 8,
    cultureFit: 8,
  }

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--brand-strong, #3b82f6)' }}>
              OFFICIAL PERFORMANCE SCORECARD
            </span>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--ink, #0f172a)', margin: '4px 0 0' }}>
              Assessment for {booking.candidateName}
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--body, #64748b)', margin: '4px 0 0' }}>
              Conducted by {booking.mentorName} • {booking.serviceName} ({booking.scheduledDate})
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

        {!scorecard ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <p style={{ fontSize: '14px', color: 'var(--muted, #64748b)' }}>
              The interviewer has not submitted the final performance scorecard for this session yet.
            </p>
          </div>
        ) : (
          <div>
            {/* Top Score Banner */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                background: 'var(--surface-soft, #f8fafc)',
                borderRadius: '12px',
                border: '1px solid var(--border, #e2e8f0)',
                marginBottom: '20px',
              }}
            >
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted, #64748b)', textTransform: 'uppercase' }}>
                  Overall Assessment Score
                </span>
                <div style={{ fontSize: '32px', fontWeight: 900, color: 'var(--brand-strong, #2563eb)' }}>
                  {scorecard.overallScore} <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--muted, #94a3b8)' }}>/ 100</span>
                </div>
              </div>
              {rec && (
                <div
                  style={{
                    padding: '8px 16px',
                    borderRadius: '20px',
                    background: rec.bg,
                    color: rec.text,
                    border: `1px solid ${rec.border}`,
                    fontWeight: 800,
                    fontSize: '13px',
                  }}
                >
                  ✓ {rec.label}
                </div>
              )}
            </div>

            {/* Rubrics Progress */}
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink, #0f172a)', marginBottom: '12px', textTransform: 'uppercase' }}>
                Performance Breakdown
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                {[
                  { label: 'Technical & Domain Knowledge', val: rubrics.domainKnowledge ?? 8 },
                  { label: 'Problem Solving & Architecture', val: rubrics.problemSolving ?? 8 },
                  { label: 'Communication & Structuring', val: rubrics.communication ?? 8 },
                  { label: 'Ownership & Culture Fit', val: rubrics.cultureFit ?? 8 },
                ].map((item) => (
                  <div key={item.label} style={{ background: 'var(--surface-soft, #f8fafc)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border, #e2e8f0)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, marginBottom: '6px' }}>
                      <span style={{ color: 'var(--ink, #0f172a)' }}>{item.label}</span>
                      <span style={{ color: 'var(--brand-strong, #2563eb)', fontWeight: 700 }}>{item.val}/10</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${item.val * 10}%`, height: '100%', background: 'var(--brand, #3b82f6)', borderRadius: '3px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#065f46', marginBottom: '4px' }}>
                ★ Key Strengths Highlighted by Interviewer
              </div>
              <div
                style={{
                  padding: '12px',
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '8px',
                  fontSize: '13px',
                  color: '#166534',
                  lineHeight: '1.5',
                }}
              >
                {scorecard.strengths}
              </div>
            </div>

            {/* Areas for Growth */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#92400e', marginBottom: '4px' }}>
                ⚡ Focus Areas & Room for Improvement
              </div>
              <div
                style={{
                  padding: '12px',
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '8px',
                  fontSize: '13px',
                  color: '#854d0e',
                  lineHeight: '1.5',
                }}
              >
                {scorecard.improvementAreas}
              </div>
            </div>

            {scorecard.suggestedNextPractice && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink, #0f172a)', marginBottom: '4px' }}>
                  🎯 Next Recommended Practice / Curriculum Focus
                </div>
                <div
                  style={{
                    padding: '12px',
                    background: 'var(--surface-soft, #f8fafc)',
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: '8px',
                    fontSize: '13px',
                    color: 'var(--ink, #0f172a)',
                  }}
                >
                  {scorecard.suggestedNextPractice}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '8px 20px',
                  borderRadius: '8px',
                  border: '1px solid var(--border, #cbd5e1)',
                  background: 'var(--surface, #ffffff)',
                  color: 'var(--ink, #0f172a)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close Scorecard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
