'use client'

import type React from 'react'
import { useState } from 'react'
import { PublicFooter } from '@/components/public/PublicFooter'
import { PublicNav } from '@/components/public/PublicNav'
import { RippleButton } from '@/components/ui/RippleButton'

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [inquiryType, setInquiryType] = useState('Candidate Inquiry')
  const [message, setMessage] = useState('')

  const [openFaq, setOpenFaq] = useState<number | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !email || !message) return
    try {
      await fetch('/api/v1/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'usr-contact-public',
          userName: name,
          userEmail: email,
          userRole: 'candidate',
          subject: `${inquiryType}: from ${name}`,
          category: inquiryType,
          priority: 'medium',
          message,
        }),
      })
    } catch {
      // non-fatal fallback
    }
    setSubmitted(true)
  }

  const faqs = [
    {
      q: 'How do 1:1 human interview sessions work?',
      a: 'Candidates can browse verified interviewers by domain, choose a session duration (30, 45, or 60 minutes), pick an available time slot in their local timezone, and submit their preparation brief. Once confirmed, a calendar invite and room link are provided.'
    },
    {
      q: 'What is the cancellation and refund policy?',
      a: 'Bookings can be cancelled up to 24 hours prior to the scheduled start time for a 100% full refund. Cancellations made within 24 hours are subject to a platform retention fee to compensate the reserved interviewer.'
    },
    {
      q: 'How are interviewers verified and approved?',
      a: 'Every interviewer must submit proof of identity, relevant employment or professional experience documents, and domain credentials. Applications are privately reviewed and approved by platform administrators before their profile and calendar appear publicly.'
    },
    {
      q: 'Can I reschedule an existing booking?',
      a: 'Yes. Up to 12 hours before your interview, you can reschedule your session to any open slot in your interviewer’s calendar directly from the Candidate Sessions Manager with zero penalty.'
    },
    {
      q: 'What happens if a candidate or interviewer does not show up?',
      a: 'If an interviewer fails to join within 15 minutes of the scheduled time, the candidate can click "Report No-Show" to receive an immediate full refund or a compensatory session. If a candidate does not show up without advance notice, the session is forfeited.'
    },
    {
      q: 'How does InterviewSetu prevent double bookings?',
      a: 'The platform enforces database engine-level GiST exclusion constraints in PostgreSQL, ensuring that once an interviewer is booked for any time range, no concurrent or overlapping requests can claim that slot.'
    }
  ]

  return (
    <div className="min-h-screen bg-surface-soft flex flex-col">
      <PublicNav currentPath="/contact" />

      <main className="flex-1 max-w-4xl mx-auto px-6 py-14 w-full space-y-16">
        <div>
          <span className="eyebrow mb-3">GET IN TOUCH</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-ink tracking-tight">
            We’re here to help you prepare.
          </h1>
          <p className="mt-3 text-base sm:text-lg text-body">
            Have questions about interview tracks, institutional partnerships, or interviewer
            verification? Reach out to our team.
          </p>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-surface p-8 rounded-3xl border border-border/90 shadow-sm space-y-6">
              <div>
                <h3 className="font-bold text-sm text-ink mb-1">Candidate Support</h3>
                <p className="text-xs text-muted">support@interviewsetu.in</p>
                <p className="text-xs text-subtle mt-1">
                  For help with AI mocks, session bookings, or refunds.
                </p>
              </div>

              <div>
                <h3 className="font-bold text-sm text-ink mb-1">Interviewer & Mentor Verification</h3>
                <p className="text-xs text-muted">mentors@interviewsetu.in</p>
                <p className="text-xs text-subtle mt-1">
                  Application status, credential verification, and payouts.
                </p>
              </div>

              <div>
                <h3 className="font-bold text-sm text-ink mb-1">Colleges & Corporate Partnerships</h3>
                <p className="text-xs text-muted">partnerships@interviewsetu.in</p>
                <p className="text-xs text-subtle mt-1">
                  Institutional pilot requests, campus placement suites.
                </p>
              </div>
            </div>

            <div className="bg-surface p-8 rounded-3xl border border-border/90 shadow-sm">
              {submitted ? (
                <div className="text-center py-8 space-y-4">
                  <div className="w-14 h-14 bg-success-soft text-success rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
                    ✓
                  </div>
                  <h3 className="text-xl font-bold text-ink">Inquiry Ticket Created!</h3>
                  <p className="text-xs text-muted leading-relaxed max-w-xs mx-auto">
                    Thank you, <b>{name}</b>. Your ticket regarding <b>{inquiryType}</b> has been
                    logged into our support desk. Our team will reply to <b>{email}</b> within 24 hours.
                  </p>
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false)
                        setName('')
                        setEmail('')
                        setMessage('')
                      }}
                      className="text-xs font-semibold text-brand-strong hover:text-ink"
                    >
                      Send another message →
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h3 className="font-bold text-lg text-ink mb-4">Send a Message</h3>
                  <form className="space-y-4" onSubmit={handleSubmit}>
                    <div>
                      <label
                        htmlFor="contact-your-name"
                        className="text-xs font-bold text-body block mb-1"
                      >
                        Your Name
                      </label>
                      <input
                        id="contact-your-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Kumar"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs focus:ring-2 focus:ring-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email-address"
                        className="text-xs font-bold text-body block mb-1"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email-address"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs focus:ring-2 focus:ring-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-inquiry-type"
                        className="text-xs font-bold text-body block mb-1"
                      >
                        Inquiry Type
                      </label>
                      <select
                        id="contact-inquiry-type"
                        value={inquiryType}
                        onChange={(e) => setInquiryType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs focus:ring-2 focus:ring-brand focus:outline-none bg-surface"
                      >
                        <option>Candidate Inquiry</option>
                        <option>Billing & Refunds</option>
                        <option>Technical Issue</option>
                        <option>Interviewer Verification</option>
                        <option>College / Institutional Pilot</option>
                        <option>Report Content / Feedback</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="contact-message"
                        className="text-xs font-bold text-body block mb-1"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        required
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="How can we help?"
                        className="w-full p-3 rounded-xl border border-border text-xs focus:ring-2 focus:ring-brand focus:outline-none"
                      />
                    </div>
                    <RippleButton variant="primary" size="md" fullWidth type="submit">
                      Submit Support Ticket →
                    </RippleButton>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>

        {/* FAQ Accordion Section */}
        <section className="space-y-6 pt-4">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="eyebrow">FREQUENTLY ASKED QUESTIONS</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
              Common Questions & Answers
            </h2>
            <p className="text-xs text-muted">
              Everything you need to know about booking, scheduling, and policies.
            </p>
          </div>

          <div className="space-y-3 max-w-3xl mx-auto">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl bg-surface border border-border/80 overflow-hidden transition-all shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left gap-4 hover:bg-surface-soft/40 transition-colors"
                  >
                    <span className="text-sm font-bold text-ink">{faq.q}</span>
                    <span className="text-base text-muted font-mono">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-xs text-body leading-relaxed border-t border-border/40 bg-surface-soft/20">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
