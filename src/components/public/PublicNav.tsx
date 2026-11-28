'use client'

import Link from 'next/link'
import { useState } from 'react'
import { RippleButton } from '@/components/ui/RippleButton'
import { SettingsLink } from '@/components/ui/SettingsLink'
import { useAuth } from '@/lib/supabase/use-auth'

export function PublicNav({ currentPath = '/' }: { currentPath?: string }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { user, role, signOut, loading } = useAuth()

  const navLinks = [
    { href: '/interview-tracks', label: 'Explore Tracks' },
    { href: '/exams', label: 'Exams & Stages' },
    { href: '/learn', label: 'Learning Academy' },
    { href: '/question-bank', label: 'Question Bank' },
    { href: '/mentors', label: 'Find Mentors' },
    { href: '/pricing', label: 'Pricing' },
  ]

  const dashboardPath =
    role === 'admin' ? '/staff' : role === 'interviewer' ? '/app/interviewer' : '/app/candidate'

  return (
    <>
      <div className="announcement">
        <span />
        <p>AI practice + real 1:1 guidance — one connected preparation journey.</p>
        <Link href="/#method">See how it works</Link>
      </div>

      <header className="site-header">
        <Link href="/" className="logo" aria-label="InterviewSetu home">
          <span className="logo-mark">
            <i />
            <i />
            <i />
          </span>
          <strong>
            Interview<span>Setu</span>
          </strong>
        </Link>

        <nav className={`desktop-nav ${mobileMenuOpen ? 'open' : ''}`}>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                currentPath === link.href ? 'active-nav-link text-brand-strong font-bold' : ''
              }
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <SettingsLink />
          {!loading && user ? (
            <div className="flex items-center gap-2">
              <Link
                href={dashboardPath}
                className="font-bold text-xs sm:text-sm text-brand-strong bg-brand-soft border border-brand-tint hover:bg-brand-tint/40 px-3 py-1.5 rounded-xl transition-all"
              >
                Dashboard →
              </Link>
              <button
                type="button"
                onClick={() => signOut()}
                className="text-xs sm:text-sm font-semibold text-body hover:text-ink px-2 py-1.5"
              >
                Sign out
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="login font-bold text-body hover:text-brand-strong px-3 py-2"
              >
                Log in
              </Link>
              <RippleButton variant="primary" size="md" asLinkHref="/register">
                Sign up
              </RippleButton>
            </>
          )}
        </div>

        <button
          type="button"
          className="icon-button menu"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {mobileMenuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </header>
    </>
  )
}
