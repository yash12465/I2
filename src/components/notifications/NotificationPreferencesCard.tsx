'use client'

import React, { useState, useEffect } from 'react'
import type { NotificationPreferences } from '@/types'

export function NotificationPreferencesCard({ userId }: { userId: string }) {
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    userId,
    emailBookingAlerts: true,
    emailReminders: true,
    inappAlerts: true,
    marketingUpdates: false,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)

  useEffect(() => {
    async function loadPrefs() {
      try {
        setLoading(true)
        const res = await fetch(`/api/v1/users/${encodeURIComponent(userId)}/notification-preferences`)
        const json = await res.json()
        if (json.success && json.data) {
          setPrefs(json.data)
        }
      } catch {
        // use defaults
      } finally {
        setLoading(false)
      }
    }
    if (userId) {
      loadPrefs()
    }
  }, [userId])

  const handleToggle = (key: keyof Omit<NotificationPreferences, 'userId' | 'updatedAt'>) => {
    setPrefs(prev => ({ ...prev, [key]: !prev[key] }))
    setSavedSuccess(false)
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const res = await fetch(`/api/v1/users/${encodeURIComponent(userId)}/notification-preferences`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prefs),
      })
      const json = await res.json()
      if (json.success) {
        setSavedSuccess(true)
        setTimeout(() => setSavedSuccess(false), 3000)
      } else {
        alert(json.error || 'Failed to save preferences')
      }
    } catch (err: any) {
      alert(err.message || 'Error saving preferences')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-6 rounded-3xl bg-surface border border-border/80 shadow-sm space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-ink">Notification & Communication Preferences</h3>
          <p className="text-xs text-muted mt-0.5">
            Choose what alerts and reminders you receive across email and in-app channels.
          </p>
        </div>
        {savedSuccess && (
          <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            Preferences Saved ✓
          </span>
        )}
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-muted">Loading preferences...</div>
      ) : (
        <div className="space-y-4 divide-y divide-border/60">
          <div className="flex items-center justify-between pt-3">
            <div>
              <p className="text-xs font-bold text-ink">Booking Confirmation Alerts</p>
              <p className="text-[11px] text-muted">
                Receive instant emails with calendar invites when a session is booked, rescheduled, or cancelled.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggle('emailBookingAlerts')}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                prefs.emailBookingAlerts ? 'bg-brand' : 'bg-surface-elevated border border-border'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  prefs.emailBookingAlerts ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between pt-4">
            <div>
              <p className="text-xs font-bold text-ink">Session 24-Hour & 1-Hour Reminders</p>
              <p className="text-[11px] text-muted">
                Advance reminder emails to ensure you prepare and enter your interview room on time.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggle('emailReminders')}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                prefs.emailReminders ? 'bg-brand' : 'bg-surface-elevated border border-border'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  prefs.emailReminders ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between pt-4">
            <div>
              <p className="text-xs font-bold text-ink">In-App Notification Bell</p>
              <p className="text-[11px] text-muted">
                Real-time badges and event drawer notifications for application status, support replies, and booking changes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggle('inappAlerts')}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                prefs.inappAlerts ? 'bg-brand' : 'bg-surface-elevated border border-border'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  prefs.inappAlerts ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between pt-4">
            <div>
              <p className="text-xs font-bold text-ink">Product & Preparation Recommendations</p>
              <p className="text-[11px] text-muted">
                Occasional curated practice question sets, track recommendations, and platform enhancements.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggle('marketingUpdates')}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                prefs.marketingUpdates ? 'bg-brand' : 'bg-surface-elevated border border-border'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  prefs.marketingUpdates ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2.5 bg-brand text-white font-bold text-xs rounded-xl shadow-sm hover:opacity-90 transition-opacity"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
