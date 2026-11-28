'use client'

import { use } from 'react'
import { CandidatePaymentCheckout } from '@/components/booking/CandidatePaymentCheckout'
import { PublicNav } from '@/components/public/PublicNav'

export default function CandidatePayPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = use(params)

  return (
    <div className="min-h-screen bg-surface-soft font-sans">
      <PublicNav currentPath="/app/candidate" />
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <CandidatePaymentCheckout bookingId={bookingId} />
      </main>
    </div>
  )
}
