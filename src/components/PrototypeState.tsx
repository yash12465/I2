'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { getDemoRoleCookie } from '@/lib/demo-role'
import { useAuth } from '@/lib/supabase/use-auth'

export type PrototypeData = {
  onboardingComplete: boolean
  completedMocks: number
  lessonComplete: boolean
  savedQuestions: number
  interviewerStatus: 'draft' | 'pending' | 'needs-information' | 'approved' | 'not-approved'
  bookingStatus: 'requested' | 'confirmed' | 'completed' | 'disputed' | 'refunded'
  feedbackSubmitted: boolean
  reducedMotion: boolean
  captions: boolean
  notifications: boolean
  auditEvents: string[]
}

const initial: PrototypeData = {
  onboardingComplete: false,
  completedMocks: 8,
  lessonComplete: false,
  savedQuestions: 1,
  interviewerStatus: 'draft',
  bookingStatus: 'requested',
  feedbackSubmitted: false,
  reducedMotion: false,
  captions: true,
  notifications: true,
  auditEvents: [],
}

type Store = {
  data: PrototypeData
  hydrated: boolean
  update: (patch: Partial<PrototypeData>, event?: string) => void
  reset: () => void
}

const Context = createContext<Store | null>(null)
const keyPrefix = 'interviewsetu-prototype-v1'

export function PrototypeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const accountKey = user?.id || `demo-${getDemoRoleCookie() || 'guest'}`
  const key = `${keyPrefix}:${accountKey}`
  const [data, setData] = useState(initial)
  const [hydratedKey, setHydratedKey] = useState<string | null>(null)

  useEffect(() => {
    let loaded = initial
    try {
      const saved = localStorage.getItem(key)
      if (saved) loaded = { ...initial, ...JSON.parse(saved) }
    } catch (error) {
      console.error('Unable to load account-specific prototype preferences.', error)
    }
    setData(loaded)
    setHydratedKey(key)
  }, [key])

  useEffect(() => {
    if (hydratedKey !== key) return
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch (error) {
      console.error('Unable to save account-specific prototype preferences.', error)
    }
    document.documentElement.dataset.reducedMotion = data.reducedMotion ? 'true' : 'false'
  }, [data, hydratedKey, key])
  const update = (patch: Partial<PrototypeData>, event?: string) =>
    setData((current) => ({
      ...current,
      ...patch,
      auditEvents: event ? [event, ...current.auditEvents].slice(0, 20) : current.auditEvents,
    }))
  const reset = () => {
    setData(initial)
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.error('Unable to reset account-specific prototype preferences.', error)
    }
  }
  return (
    <Context.Provider value={{ data, hydrated: hydratedKey === key, update, reset }}>
      {children}
    </Context.Provider>
  )
}

export function usePrototypeState() {
  const value = useContext(Context)
  if (!value) throw new Error('usePrototypeState must be used inside PrototypeProvider')
  return value
}
