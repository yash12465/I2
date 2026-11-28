'use client'

import Link from 'next/link'
import { use, useEffect, useState } from 'react'
import { InterviewCall } from '@/components/call/InterviewCall'
import { apiUrl } from '@/lib/api'
import { useAuth } from '@/lib/supabase/use-auth'

export default function InterviewRoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>
  searchParams: Promise<{ role?: string; name?: string }>
}) {
  const { roomId } = use(params)
  const query = use(searchParams)
  const { profile, user, session } = useAuth()
  const [role, setRole] = useState<'candidate' | 'interviewer'>(
    query.role === 'interviewer' ? 'interviewer' : 'candidate',
  )
  const [joinAllowed, setJoinAllowed] = useState(false)
  const [accessReason, setAccessReason] = useState('Checking room access…')
  const [accessLoading, setAccessLoading] = useState(true)
  const fallback = role === 'interviewer' ? 'Interviewer' : 'Candidate'
  const name = query.name || profile?.name || user?.user_metadata?.name || fallback

  useEffect(() => {
    let cancelled = false
    async function load() {
      setAccessLoading(true)
      try {
        const headers: Record<string, string> = {}
        if (session?.access_token) {
          headers.Authorization = `Bearer ${session.access_token}`
        }
        const res = await fetch(apiUrl(`/bookings/${roomId}/room-access`), {
          cache: 'no-store',
          headers,
        })
        const data = await res.json()
        if (cancelled) return
        if (res.ok && data.success && data.data?.allowed) {
          setJoinAllowed(true)
          setAccessReason('')
          if (data.data.role === 'interviewer' || data.data.role === 'candidate') {
            setRole(data.data.role)
          }
        } else {
          setJoinAllowed(false)
          setAccessReason(
            data.error ||
              data.data?.reason ||
              'Join is locked. Confirm the booking and wait for the join window.',
          )
        }
      } catch {
        if (!cancelled) {
          setJoinAllowed(false)
          setAccessReason('Could not verify room access. Try again when you are online.')
        }
      } finally {
        if (!cancelled) setAccessLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [roomId, session?.access_token])

  return (
    <main className="min-h-screen bg-surface-soft px-4 py-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="text-sm font-semibold text-ink">
            InterviewSetu
          </Link>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRole('candidate')}
              className={`min-h-11 rounded-xl px-3 text-xs font-semibold ${role === 'candidate' ? 'bg-brand text-inverse' : 'border border-border text-ink'}`}
            >
              Candidate
            </button>
            <button
              type="button"
              onClick={() => setRole('interviewer')}
              className={`min-h-11 rounded-xl px-3 text-xs font-semibold ${role === 'interviewer' ? 'bg-brand text-inverse' : 'border border-border text-ink'}`}
            >
              Interviewer
            </button>
          </div>
        </div>

        {!accessLoading && !joinAllowed && (
          <div className="rounded-2xl border border-warning-border bg-warning-soft/40 px-4 py-3 text-xs text-warning">
            {accessReason}
          </div>
        )}

        <InterviewCall
          roomId={roomId}
          name={String(name)}
          role={role}
          joinAllowed={!accessLoading && joinAllowed}
          joinToken={session?.access_token}
          userId={user?.id}
          joinBlockedReason={
            accessLoading
              ? 'Checking booking access…'
              : accessReason || 'Join is locked until this booking is confirmed.'
          }
        />
      </div>
    </main>
  )
}
