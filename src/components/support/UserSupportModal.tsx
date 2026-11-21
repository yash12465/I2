'use client'

import React, { useState, useEffect } from 'react'
import type { SupportTicket } from '@/types'

export function UserSupportModal({
  isOpen,
  onClose,
  userId,
  userName,
  userEmail,
  userRole = 'candidate',
}: {
  isOpen: boolean
  onClose: () => void
  userId: string
  userName: string
  userEmail: string
  userRole?: string
}) {
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new')
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('Technical Issue')
  const [priority, setPriority] = useState('medium')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedSuccess, setSubmittedSuccess] = useState(false)
  const [myTickets, setMyTickets] = useState<SupportTicket[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  const fetchMyTickets = async () => {
    try {
      setLoadingHistory(true)
      const res = await fetch(`/api/v1/support/tickets?userId=${encodeURIComponent(userId)}`)
      const json = await res.json()
      if (json.success) {
        setMyTickets(json.data || [])
      }
    } catch {
      // non-fatal
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    if (isOpen && activeTab === 'history') {
      fetchMyTickets()
    }
  }, [isOpen, activeTab])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !message.trim()) return

    try {
      setIsSubmitting(true)
      const res = await fetch('/api/v1/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          userName: userName || 'User',
          userEmail: userEmail || 'user@example.com',
          userRole,
          subject,
          category,
          priority,
          message,
        }),
      })
      const json = await res.json()
      if (json.success) {
        setSubmittedSuccess(true)
        setSubject('')
        setMessage('')
      } else {
        alert(json.error || 'Failed to submit ticket')
      }
    } catch (err: any) {
      alert(err.message || 'Error submitting ticket')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-surface border border-border rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 className="text-base font-bold text-ink">InterviewSetu Help & Support Desk</h2>
            <p className="text-xs text-muted">We typically respond to inquiries within 24 hours.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-soft hover:bg-surface-elevated flex items-center justify-center text-muted hover:text-ink text-sm"
          >
            ✕
          </button>
        </div>

        {/* Tab buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('new')
              setSubmittedSuccess(false)
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'new'
                ? 'bg-ink text-surface-inverse'
                : 'bg-surface-soft text-body hover:bg-surface-elevated'
            }`}
          >
            Log New Ticket
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'history'
                ? 'bg-ink text-surface-inverse'
                : 'bg-surface-soft text-body hover:bg-surface-elevated'
            }`}
          >
            My Inquiries ({myTickets.length})
          </button>
        </div>

        {activeTab === 'new' ? (
          submittedSuccess ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 bg-emerald-500/10 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                ✓
              </div>
              <h3 className="text-base font-bold text-ink">Ticket Successfully Submitted!</h3>
              <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed">
                Thank you, <b>{userName}</b>. Your ticket has been logged and assigned to our priority queue. You will receive in-app and email updates on resolution.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubmittedSuccess(false)}
                  className="px-4 py-2 bg-surface-soft text-xs font-semibold text-ink rounded-xl border border-border"
                >
                  Log Another Issue
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="px-4 py-2 bg-ink text-surface-inverse text-xs font-bold rounded-xl"
                >
                  View My Tickets →
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-body block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border text-xs bg-surface text-ink focus:outline-none"
                  >
                    <option>Technical Issue</option>
                    <option>Billing & Refunds</option>
                    <option>Interview Disruption</option>
                    <option>Verification & Profile</option>
                    <option>General Inquiry</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-body block mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border text-xs bg-surface text-ink focus:outline-none"
                  >
                    <option value="low">Low - General inquiry</option>
                    <option value="medium">Medium - Practice issue</option>
                    <option value="high">High - Scheduled session problem</option>
                    <option value="urgent">Urgent - Session in progress disrupted</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-body block mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mentor did not show up or audio dropped"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-body block mb-1">Describe the problem</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Provide context, booking reference (if applicable), and what happened..."
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  className="w-full p-3 rounded-xl border border-border text-xs bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-brand text-white font-bold text-xs rounded-xl shadow-sm hover:opacity-90 transition-opacity"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Support Ticket →'}
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {loadingHistory ? (
              <div className="py-12 text-center text-xs text-muted">Loading your tickets...</div>
            ) : myTickets.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted">
                You have not submitted any support tickets yet.
              </div>
            ) : (
              myTickets.map(ticket => (
                <div key={ticket.id} className="p-4 rounded-2xl bg-surface-soft border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-ink">{ticket.subject}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                      ticket.status === 'resolved'
                        ? 'bg-emerald-500/10 text-emerald-600'
                        : ticket.status === 'in_progress'
                        ? 'bg-indigo-500/10 text-indigo-600'
                        : 'bg-amber-500/10 text-amber-600'
                    }`}>
                      {ticket.status === 'in_progress' ? 'In Progress' : ticket.status}
                    </span>
                  </div>
                  <p className="text-xs text-body whitespace-pre-wrap">{ticket.message}</p>
                  {ticket.adminResponse && (
                    <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-ink space-y-1">
                      <p className="font-bold text-[11px] text-indigo-600">Response from {ticket.resolvedBy || 'Support Team'}:</p>
                      <p>{ticket.adminResponse}</p>
                    </div>
                  )}
                  <div className="text-[10px] text-subtle">Reference: {ticket.id}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
