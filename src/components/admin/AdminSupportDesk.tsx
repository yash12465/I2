'use client'

import React, { useState, useEffect } from 'react'
import type { SupportTicket } from '@/types'

export function AdminSupportDesk() {
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null)
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [replyText, setReplyText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchTickets = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/v1/support/tickets')
      const json = await res.json()
      if (json.success) {
        setTickets(json.data || [])
      } else {
        setError(json.error || 'Failed to load support tickets')
      }
    } catch (err: any) {
      setError(err.message || 'Network error loading tickets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTickets()
  }, [])

  const handleUpdateStatus = async (ticketId: string, newStatus: string, adminResponse?: string) => {
    try {
      setIsSubmitting(true)
      const res = await fetch(`/api/v1/support/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          adminResponse: adminResponse || undefined,
          resolvedBy: 'Super Admin',
        }),
      })
      const json = await res.json()
      if (json.success) {
        setTickets(prev => prev.map(t => (t.id === ticketId ? json.data : t)))
        if (selectedTicket?.id === ticketId) {
          setSelectedTicket(json.data)
        }
        setReplyText('')
      } else {
        alert(json.error || 'Failed to update ticket')
      }
    } catch (err: any) {
      alert(err.message || 'Error updating ticket')
    } finally {
      setIsSubmitting(false)
    }
  }

  const filteredTickets = tickets.filter(t => {
    if (statusFilter !== 'All' && t.status !== statusFilter) return false
    if (categoryFilter !== 'All' && t.category !== categoryFilter) return false
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      return (
        t.subject.toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      )
    }
    return true
  })

  const openCount = tickets.filter(t => t.status === 'open').length
  const inProgressCount = tickets.filter(t => t.status === 'in_progress').length
  const resolvedCount = tickets.filter(t => t.status === 'resolved').length

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'urgent':
        return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
      case 'high':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
      case 'low':
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
      default:
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
    }
  }

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'resolved':
      case 'closed':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
      case 'in_progress':
        return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
      default:
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-surface border border-border/80 shadow-sm">
          <p className="text-xs font-semibold text-muted uppercase tracking-wider">Total Inquiries</p>
          <h3 className="text-2xl font-bold text-ink mt-1">{tickets.length}</h3>
          <p className="text-xs text-subtle mt-1">Platform user tickets</p>
        </div>
        <div className="p-5 rounded-2xl bg-surface border border-border/80 shadow-sm">
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Open / Pending</p>
          <h3 className="text-2xl font-bold text-ink mt-1">{openCount}</h3>
          <p className="text-xs text-subtle mt-1">Awaiting admin review</p>
        </div>
        <div className="p-5 rounded-2xl bg-surface border border-border/80 shadow-sm">
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">In Progress</p>
          <h3 className="text-2xl font-bold text-ink mt-1">{inProgressCount}</h3>
          <p className="text-xs text-subtle mt-1">Under active resolution</p>
        </div>
        <div className="p-5 rounded-2xl bg-surface border border-border/80 shadow-sm">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Resolved</p>
          <h3 className="text-2xl font-bold text-ink mt-1">{resolvedCount}</h3>
          <p className="text-xs text-subtle mt-1">Successfully addressed</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-surface border border-border/80 shadow-sm flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-bold text-muted uppercase mr-1">Status:</span>
          {['All', 'open', 'in_progress', 'resolved'].map(status => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors capitalize ${
                statusFilter === status
                  ? 'bg-ink text-surface-inverse'
                  : 'bg-surface-soft hover:bg-surface-elevated text-body'
              }`}
            >
              {status === 'in_progress' ? 'In Progress' : status}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs border border-border bg-surface text-body focus:outline-none"
          >
            <option value="All">All Categories</option>
            <option value="Billing & Refunds">Billing & Refunds</option>
            <option value="Technical Issue">Technical Issue</option>
            <option value="Interview Disruption">Interview Disruption</option>
            <option value="Verification & Profile">Verification & Profile</option>
            <option value="General Inquiry">General Inquiry</option>
          </select>
          <input
            type="text"
            placeholder="Search tickets or users..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="px-3.5 py-1.5 rounded-xl text-xs border border-border bg-surface text-body focus:outline-none w-full sm:w-56"
          />
        </div>
      </div>

      {/* Tickets Table */}
      <div className="rounded-2xl bg-surface border border-border/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-muted">Loading support desk tickets...</div>
        ) : error ? (
          <div className="py-12 text-center text-xs text-red-500">Error: {error}</div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted">
            No support tickets match the current filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-body border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-soft/60 text-muted uppercase font-bold text-[10px]">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredTickets.map(t => (
                  <tr key={t.id} className="hover:bg-surface-soft/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-ink">
                      {t.id.slice(0, 12)}...
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink">{t.userName}</div>
                      <div className="text-[11px] text-muted">{t.userEmail}</div>
                    </td>
                    <td className="py-3 px-4">{t.category}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${getPriorityBadge(t.priority)}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate font-medium text-ink">
                      {t.subject}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${getStatusBadge(t.status)}`}>
                        {t.status === 'in_progress' ? 'In Progress' : t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTicket(t)}
                        className="px-3 py-1 bg-surface-soft hover:bg-surface-elevated text-ink font-semibold rounded-lg text-xs border border-border/80 transition-colors"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ticket Details Inspection & Resolution Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-mono text-muted uppercase">{selectedTicket.id}</span>
                <h3 className="text-lg font-bold text-ink mt-0.5">{selectedTicket.subject}</h3>
                <p className="text-xs text-muted mt-0.5">
                  Logged by <b>{selectedTicket.userName}</b> ({selectedTicket.userEmail}) · Role: <span className="capitalize">{selectedTicket.userRole}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="w-8 h-8 rounded-full bg-surface-soft hover:bg-surface-elevated flex items-center justify-center text-muted hover:text-ink text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-surface-soft border border-border/70 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-muted">
                <span>Category: {selectedTicket.category}</span>
                <span>Priority: <span className="capitalize">{selectedTicket.priority}</span></span>
              </div>
              <p className="text-xs text-body leading-relaxed whitespace-pre-wrap">
                {selectedTicket.message}
              </p>
            </div>

            {selectedTicket.adminResponse && (
              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 space-y-1">
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Official Admin Response ({selectedTicket.resolvedBy || 'Support Team'}):
                </p>
                <p className="text-xs text-body leading-relaxed">
                  {selectedTicket.adminResponse}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-body block">
                Post Official Admin Response & Update Status
              </label>
              <textarea
                rows={3}
                placeholder="Type response to candidate / interviewer (will trigger notification)..."
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                className="w-full p-3 rounded-xl border border-border bg-surface text-xs text-ink focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="flex gap-2">
                {selectedTicket.status !== 'in_progress' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleUpdateStatus(selectedTicket.id, 'in_progress', replyText)}
                    className="px-3.5 py-2 bg-surface-soft hover:bg-surface-elevated text-xs font-semibold text-ink rounded-xl border border-border"
                  >
                    Mark In Progress
                  </button>
                )}
                {selectedTicket.status !== 'resolved' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleUpdateStatus(selectedTicket.id, 'resolved', replyText || 'Issue investigated and resolved.')}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-xl shadow-sm"
                  >
                    Resolve Ticket ✓
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
