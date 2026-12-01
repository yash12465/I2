'use client'

import type React from 'react'
import { useEffect, useState } from 'react'
import { apiUrl } from '@/lib/api'
import {
  bookingStartTimestamp,
  formatWhen,
  isBookingUpcoming,
  loadBookings,
  loadJson,
  loadNotifications,
  rupees,
  type AppNotification,
  type LiveBooking,
} from '@/lib/portal'
import { useAuth } from '@/lib/supabase/use-auth'
import { useEscapeKey } from '@/lib/use-escape-key'
import { InterviewerApprovalBanner } from './auth/InterviewerApprovalBanner'
import { InterviewerScheduleManager } from './booking/InterviewerScheduleManager'
import { InterviewCall } from './call/InterviewCall'
import { usePrototypeState } from './PrototypeState'
import { InterviewerProfileEditor } from './profile/InterviewerProfileEditor'
import { AppearanceSettings } from './ui/AppearanceSettings'
import { NotificationBell } from './ui/NotificationBell'
import { RoleSwitcher } from './ui/RoleSwitcher'
import { UserSupportModal } from './support/UserSupportModal'
import { NotificationPreferencesCard } from './notifications/NotificationPreferencesCard'

type Page =
  | 'dashboard'
  | 'bookings'
  | 'booking'
  | 'calendar'
  | 'session'
  | 'feedback'
  | 'candidates'
  | 'profile'
  | 'expertise'
  | 'services'
  | 'earnings'
  | 'reviews'
  | 'notifications'
  | 'settings'

function IIcon({ name }: { name: string }) {
  const p: Record<string, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    card: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />
      </>
    ),
    star: <path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.7l6.2-.9Z" />,
    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19 13.5v-3l2-1-2-3-2 1a8 8 0 0 0-3-1.7L14 3h-4L9.6 5A8 8 0 0 0 7 6.5L5 5.5l-2 3 2 2v3l-2 2 2 3 2-1a8 8 0 0 0 3 1.7l.4 2h4l.4-2a8 8 0 0 0 3-1.7l2 1 2-3-2-2Z" />
      </>
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    check: <path d="m5 12 4 4L19 7" />,
    mic: (
      <>
        <rect x="8" y="3" width="8" height="13" rx="4" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </>
    ),
    camera: (
      <>
        <rect x="3" y="6" width="13" height="12" rx="2" />
        <path d="m16 10 5-3v10l-5-3" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 5 5" />
      </>
    ),
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {p[name] || p.grid}
    </svg>
  )
}
const Btn = ({
  children,
  onClick,
  quiet = false,
  disabled = false,
}: {
  children: React.ReactNode
  onClick?: () => void
  quiet?: boolean
  disabled?: boolean
}) => (
  <button
    type="button"
    className={`app-button ${quiet ? 'quiet' : ''}`}
    onClick={onClick}
    disabled={disabled}
  >
    {children}
  </button>
)

function Application({ finish, exit }: { finish: () => void; exit: () => void }) {
  const { data, update } = usePrototypeState()
  const [step, setStep] = useState(1)
  const [selected, setSelected] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)
  const titles = [
    'Account & identity',
    'Expertise & categories',
    'Qualifications & evidence',
    'Public profile',
    'Availability & services',
    'Review & submit',
  ]
  const toggle = (x: string) =>
    setSelected((s) => (s.includes(x) ? s.filter((v) => v !== x) : [...s, x]))
  if (data.interviewerStatus !== 'draft' || submitted)
    return (
      <div className="interviewer-status">
        <button type="button" className="app-logo dark" onClick={exit}>
          <span>IS</span>
          <b>InterviewSetu</b>
        </button>
        <div className="status-hero">
          <span>
            <IIcon name="check" />
          </span>
          <p>APPLICATION SUBMITTED</p>
          <h1>
            {data.interviewerStatus === 'approved'
              ? 'Your application is approved.'
              : data.interviewerStatus === 'needs-information'
                ? 'More information is needed.'
                : data.interviewerStatus === 'not-approved'
                  ? 'Application decision available.'
                  : 'Your application is under review.'}
          </h1>
          <p>
            Reference: <b>DEMO-INT-2048</b> · Submitted just now
          </p>
        </div>
        <section>
          <div className="status-timeline">
            {['Submitted', 'Under review', 'Decision'].map((x, i) => (
              <div className={i === 0 ? 'active' : ''} key={x}>
                <i>{i === 0 ? '✓' : i + 1}</i>
                <b>{x}</b>
                <small>{i === 0 ? 'Complete' : 'No timing promised'}</small>
              </div>
            ))}
          </div>
          <h2>What happens next</h2>
          <p>
            Your profile and evidence are read-only while under review. If more information is
            needed, it will appear in this status centre.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <Btn quiet onClick={() => setSubmitted(false)}>
              View application
            </Btn>
            <Btn onClick={finish}>
              Open approved workspace <IIcon name="arrow" />
            </Btn>
          </div>
          <small>
            Prototype control: workspace preview allows testing verified interviewer tools.
          </small>
        </section>
      </div>
    )
  return (
    <div className="application-shell">
      <header>
        <button type="button" className="app-logo dark" onClick={exit}>
          <span>IS</span>
          <b>InterviewSetu</b>
        </button>
        <div>
          <small>INTERVIEWER APPLICATION</small>
          <b>{titles[step - 1]}</b>
        </div>
        <span>Saved just now · Prototype</span>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={finish}
            style={{ fontWeight: 600, color: 'var(--brand-strong)' }}
          >
            Skip to workspace →
          </button>
          <button type="button" onClick={exit}>
            Save & exit
          </button>
        </div>
      </header>
      <div className="application-progress">
        {titles.map((x, i) => (
          <button
            type="button"
            className={step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''}
            onClick={() => setStep(i + 1)}
            key={x}
          >
            <i>{step > i + 1 ? '✓' : i + 1}</i>
            <span>{x}</span>
          </button>
        ))}
      </div>
      <main>
        <section className="application-form">
          <div className="application-title">
            <span>STEP {step} OF 6</span>
            <h1>{titles[step - 1]}</h1>
            <p>
              {
                [
                  'Tell us who you are. Private verification fields are never shown publicly.',
                  'What interviews can you confidently conduct?',
                  'Help candidates understand your relevant background.',
                  'Shape what candidates see before they book.',
                  'Define when and how you would conduct sessions.',
                  'Check every section before submitting.',
                ][step - 1]
              }
            </p>
          </div>
          {step === 1 && (
            <div className="form-grid">
              <label>
                Legal / full name <small>Private verification field</small>
                <input defaultValue="Riya Mehta" />
              </label>
              <label>
                Display name <small>Shown publicly</small>
                <input defaultValue="Riya Mehta" />
              </label>
              <label>
                Email <small>Verified</small>
                <input defaultValue="riya@example.com" />
              </label>
              <label>
                Professional title
                <input defaultValue="Senior Software Engineer" />
              </label>
              <label>
                Country / timezone
                <select>
                  <option>India · Asia/Kolkata</option>
                </select>
              </label>
              <label>
                Short headline
                <input defaultValue="Technical mock interviews & project defence" />
              </label>
              <div className="upload-field full">
                <span>RM</span>
                <div>
                  <b>Profile photo</b>
                  <small>JPG or PNG · Public after approval</small>
                </div>
                <button type="button" onClick={() => alert('Demo: Profile photo attached.')}>
                  Choose image
                </button>
              </div>
            </div>
          )}
          {step === 2 && (
            <>
              <h3 className="form-section-title">Interviewer identity</h3>
              <div className="select-cards">
                {[
                  'Professional / Hiring practitioner',
                  'Examination-cleared candidate',
                  'Subject-matter expert / Faculty',
                  'Communication or career coach',
                ].map((x) => (
                  <button
                    type="button"
                    className={selected.includes(x) ? 'active' : ''}
                    onClick={() => toggle(x)}
                    key={x}
                  >
                    <i>{selected.includes(x) ? '✓' : '+'}</i>
                    <b>{x}</b>
                  </button>
                ))}
              </div>
              <h3 className="form-section-title">Categories</h3>
              <label className="category-search">
                <IIcon name="search" />
                <input placeholder="Search admin-configured categories" />
              </label>
              <div className="category-tree">
                {[
                  'Software & IT',
                  'Data & Analytics',
                  'College Placements',
                  'Business & Management',
                  'Communication & Group Discussions',
                ].map((x, i) => (
                  <button
                    type="button"
                    className={i < 2 ? 'active' : ''}
                    onClick={() => toggle(x)}
                    key={x}
                  >
                    <span>{x}</span>
                    <small>
                      {i === 0 ? 'Frontend · Backend · System Design' : 'View subcategories'}
                    </small>
                    <i>{i < 2 ? '✓' : '+'}</i>
                  </button>
                ))}
              </div>
              <h3 className="form-section-title">Formats, level and language</h3>
              <div className="application-chips">
                {[
                  'Technical round',
                  'Behavioural',
                  'Resume review',
                  'Single interviewer',
                  'Intermediate',
                  'Advanced',
                  'English',
                  'Hindi',
                ].map((x) => (
                  <button
                    type="button"
                    className={selected.includes(x) ? 'active' : ''}
                    onClick={() => toggle(x)}
                    key={x}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <div className="verify-note">
                <b>Verification is private and reviewed by authorised staff.</b>
                <p>Sensitive documents are never displayed on your public profile.</p>
              </div>
              <div className="form-grid">
                <label>
                  Organisation <small>Private</small>
                  <input defaultValue="Sample Technology Company" />
                </label>
                <label>
                  Current role
                  <input defaultValue="Senior Software Engineer" />
                </label>
                <label>
                  Years in role
                  <select>
                    <option>5–7 years</option>
                  </select>
                </label>
                <label>
                  Primary domain
                  <input defaultValue="Backend systems" />
                </label>
              </div>
              <div className="evidence-upload">
                <IIcon name="card" />
                <div>
                  <b>Employment evidence</b>
                  <p>PDF · Maximum 5 MB · Prototype upload</p>
                </div>
                <button
                  type="button"
                  onClick={() => alert('Demo: Document uploaded successfully.')}
                >
                  Upload file
                </button>
              </div>
              <div className="uploaded-file">
                <span>PDF</span>
                <div>
                  <b>employment-letter-sample.pdf</b>
                  <small>1.2 MB · Ready for private review</small>
                </div>
                <em>Uploaded</em>
                <button type="button" onClick={() => alert('Document removed.')}>
                  Remove
                </button>
              </div>
              <label className="consent-check">
                <input type="checkbox" defaultChecked /> I confirm I have permission to share this
                document for verification.
              </label>
            </>
          )}
          {step === 4 && (
            <div className="profile-edit">
              <div className="form-grid">
                <label>
                  Professional headline
                  <input defaultValue="Senior Software Engineer | Technical Mock Interviews" />
                </label>
                <label>
                  Languages
                  <input defaultValue="English, Hindi" />
                </label>
                <label className="full">
                  About / bio
                  <textarea defaultValue="I help early-career engineers explain projects, reason through trade-offs and respond confidently to technical follow-up questions." />
                </label>
                <label className="full">
                  What candidates should prepare
                  <textarea defaultValue="Bring one project you can discuss in detail and the target role description." />
                </label>
                <label className="full">
                  Session includes
                  <textarea defaultValue="Realistic questions, spoken feedback and clear next practice steps." />
                </label>
                <label className="full">
                  Limits / disclaimer
                  <textarea defaultValue="Independent practice guidance. I do not represent an official hiring or examination board and cannot guarantee outcomes." />
                </label>
              </div>
              <ProfilePreview />
            </div>
          )}
          {step === 5 && (
            <>
              <div className="availability-builder">
                <div className="block-title">
                  <div>
                    <span>TIMEZONE</span>
                    <h2>Asia/Kolkata · IST</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => alert('Typical weekday evening hours applied.')}
                  >
                    Use typical hours
                  </button>
                </div>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((x, i) => (
                  <div key={x}>
                    <b>{x}</b>
                    {i < 4 ? (
                      <>
                        <span>5:30 PM</span>
                        <em>to</em>
                        <span>8:30 PM</span>
                        <button type="button">×</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => alert('New slot added for Friday.')}>
                        + Add hours
                      </button>
                    )}
                  </div>
                ))}
                <footer>
                  <label>
                    Buffer
                    <select>
                      <option>15 minutes</option>
                    </select>
                  </label>
                  <label>
                    Advance notice
                    <select>
                      <option>24 hours</option>
                    </select>
                  </label>
                  <label>
                    Booking window
                    <select>
                      <option>30 days</option>
                    </select>
                  </label>
                </footer>
              </div>
              <div className="service-builder">
                <div>
                  <span>DEMO SERVICE · ACTIVE</span>
                  <button type="button" onClick={() => alert('Service duplicated for editing.')}>
                    Duplicate
                  </button>
                </div>
                <h2>Technical Mock Interview</h2>
                <div>
                  <b>45 minutes</b>
                  <b>1:1 video</b>
                  <b>English / Hindi</b>
                </div>
                <p>
                  Realistic technical and project questions with spoken feedback and a written
                  scorecard.
                </p>
                <dl>
                  <dt>Candidate price</dt>
                  <dd>₹1,199</dd>
                  <dt>Illustrative net after demo fee</dt>
                  <dd>₹959</dd>
                </dl>
                <small>
                  Cancellation terms follow platform policy; hidden terms cannot be added.
                </small>
              </div>
            </>
          )}
          {step === 6 && (
            <>
              <div className="review-completeness">
                <div>
                  <strong>100%</strong>
                  <span>
                    <b>Application complete</b>
                    <small>All required prototype sections are ready.</small>
                  </span>
                </div>
                {titles.slice(0, 5).map((x, i) => (
                  <button type="button" onClick={() => setStep(i + 1)} key={x}>
                    <IIcon name="check" />
                    <span>
                      <b>{x}</b>
                      <small>
                        {i === 2
                          ? '1 private evidence file'
                          : i === 4
                            ? '4 weekly availability ranges · 1 service'
                            : 'Complete'}
                      </small>
                    </span>
                    Edit
                  </button>
                ))}
              </div>
              <label className="consent-check">
                <input type="checkbox" defaultChecked /> I confirm this information is accurate and
                understand the platform guidelines.
              </label>
              <label className="consent-check">
                <input type="checkbox" /> Send optional product and marketing updates.
              </label>
            </>
          )}
          <footer className="application-actions">
            <Btn quiet onClick={() => step > 1 && setStep(step - 1)} disabled={step === 1}>
              Back
            </Btn>
            <Btn
              onClick={() => {
                if (step < 6) return setStep(step + 1)
                setSubmitted(true)
                update({ interviewerStatus: 'pending' }, 'Interviewer submitted application')
              }}
            >
              {step === 6 ? 'Submit application' : 'Continue'} <IIcon name="arrow" />
            </Btn>
          </footer>
        </section>
        <aside className="application-summary">
          {step === 4 ? (
            <ProfilePreview />
          ) : (
            <>
              <span>APPLICATION SUMMARY</span>
              <div className="summary-avatar">RM</div>
              <h3>Riya Mehta</h3>
              <p>Senior Software Engineer</p>
              <dl>
                <div>
                  <dt>Identity</dt>
                  <dd>{step > 1 ? 'Professional' : 'In progress'}</dd>
                </div>
                <div>
                  <dt>Categories</dt>
                  <dd>{step > 2 ? '2 selected' : 'Not added'}</dd>
                </div>
                <div>
                  <dt>Evidence</dt>
                  <dd>{step > 3 ? 'Uploaded' : 'Not added'}</dd>
                </div>
                <div>
                  <dt>Availability</dt>
                  <dd>{step > 5 ? 'Configured' : 'Not added'}</dd>
                </div>
              </dl>
              <small>This summary is stored only in the current prototype session.</small>
            </>
          )}
        </aside>
      </main>
    </div>
  )
}

function ProfilePreview() {
  return (
    <div className="interviewer-preview">
      <span>PUBLIC PROFILE PREVIEW</span>
      <div className="preview-avatar">
        RM
        <i />
      </div>
      <h3>Riya Mehta</h3>
      <p>Senior Software Engineer | Technical Mock Interviews</p>
      <div>
        <b>Software Engineering</b>
        <b>Project Defence</b>
      </div>
      <small>English · Hindi</small>
      <hr />
      <p>I help early-career engineers explain projects and reason through technical trade-offs.</p>
      <em>Verification controlled by platform review</em>
    </div>
  )
}

// [page, label, icon, short label for the mobile bottom bar]
const nav: [Page, string, string, string?][] = [
  ['dashboard', 'Overview', 'grid'],
  ['bookings', 'Bookings', 'card'],
  ['calendar', 'Calendar & Availability', 'calendar', 'Calendar'],
  ['candidates', 'Candidate History', 'users', 'Candidates'],
  ['profile', 'My Profile', 'user'],
  ['expertise', 'Expertise & Categories', 'star'],
  ['services', 'Pricing & Packages', 'card'],
  ['earnings', 'Earnings & Payouts', 'chart'],
  ['reviews', 'Reviews', 'star'],
  ['notifications', 'Notifications', 'bell'],
  ['settings', 'Settings', 'settings'],
]

function Shell({
  page,
  setPage,
  exit,
  children,
}: {
  page: Page
  setPage: (p: Page) => void
  exit: () => void
  children: React.ReactNode
}) {
  const { signOut, user, profile } = useAuth()
  const displayName = profile?.name || user?.user_metadata?.name || 'Riya Mehta'
  const initials =
    displayName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'RM'
  const isReview =
    profile?.status === 'under_review' ||
    profile?.interviewer_profile?.verificationStatus === 'under_review'

  const [showSupportModal, setShowSupportModal] = useState(false)

  return (
    <div className="candidate-shell interviewer-shell">
      <aside
        className="app-sidebar"
        onWheel={(e) => {
          const navEl = e.currentTarget.querySelector('nav')
          if (navEl && !navEl.contains(e.target as Node)) {
            navEl.scrollTop += e.deltaY
          }
        }}
      >
        <button type="button" className="app-logo" onClick={exit}>
          <span>IS</span>
          <b>InterviewSetu</b>
        </button>
        <div className="workspace-label">INTERVIEWER SPACE</div>
        <nav>
          {nav.map(([p, l, i, short]) => (
            <button
              type="button"
              className={page === p || (p === 'bookings' && page === 'booking') ? 'active' : ''}
              onClick={() => setPage(p)}
              key={p}
              aria-label={l}
            >
              <IIcon name={i} />
              <span className="nav-label">{l}</span>
              <span className="nav-short" aria-hidden="true">
                {short ?? l}
              </span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button type="button" onClick={() => setPage('profile')}>
            <span className="avatar">{initials}</span>
            <span>
              <b>{displayName}</b>
              <small>{isReview ? 'Under review' : 'Verified interviewer'}</small>
            </span>
          </button>
          <button type="button" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      </aside>
      <section className="app-workspace">
        <header className="app-topbar">
          <div>
            <small>
              INTERVIEWER / {nav.find((n) => n[0] === page)?.[1].toUpperCase() || 'SESSION'}
            </small>
          </div>
          <RoleSwitcher currentRole="interviewer" userName={displayName} />
          <label>
            <IIcon name="search" />
            <input placeholder="Search bookings" />
          </label>
          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            title="Help Desk & Support"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border, #e2e8f0)',
              background: 'var(--surface, #ffffff)',
              color: 'var(--text, #1e293b)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Help
          </button>
          <NotificationBell customUserId={user?.id || 'usr-mentor-1'} />
          <button
            type="button"
            className="avatar cursor-pointer"
            onClick={() => setPage('profile')}
            aria-label="Open profile"
          >
            {initials}
          </button>
        </header>
        <main className="app-main page-enter" key={page}>
          <InterviewerApprovalBanner />
          {children}
        </main>
      </section>

      <UserSupportModal
        isOpen={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        userId={user?.id || 'usr-mentor-1'}
        userName={displayName}
        userEmail={user?.email || 'mentor@example.com'}
        userRole="interviewer"
      />
    </div>
  )
}
const Title = ({
  eye,
  title,
  copy,
  action,
}: {
  eye: string
  title: string
  copy: string
  action?: React.ReactNode
}) => (
  <div className="app-page-title">
    <div className="app-title-text">
      <p>{eye}</p>
      <h1>{title}</h1>
      <span>{copy}</span>
    </div>
    {action && <div className="app-title-actions">{action}</div>}
  </div>
)

function Dashboard({ go }: { go: (p: Page) => void }) {
  const { update } = usePrototypeState()
  const { user, profile } = useAuth()
  const mentorId = user?.id || 'usr-mentor-1'
  const [bookings, setBookings] = useState<LiveBooking[]>([])
  const [rating, setRating] = useState('—')
  const [reviewCount, setReviewCount] = useState(0)
  const [feedbackToast, setFeedbackToast] = useState('')

  useEffect(() => {
    loadBookings('interviewer', mentorId).then(setBookings)
    loadJson<{ stats?: { averageRating: number; totalReviews: number } }>(
      `/mentors/${mentorId}/reviews`,
    ).then((json) => {
      if (!json?.stats || !json.stats.totalReviews) return
      setRating(String(json.stats.averageRating))
      setReviewCount(json.stats.totalReviews)
    })
  }, [mentorId])

  const upcoming = bookings
    .filter((booking) => booking.status === 'confirmed' && isBookingUpcoming(booking))
    .sort(
      (a, b) =>
        (bookingStartTimestamp(a) ?? Number.MAX_SAFE_INTEGER) -
        (bookingStartTimestamp(b) ?? Number.MAX_SAFE_INTEGER),
    )
  const completed = bookings.filter((booking) => booking.status === 'completed')
  const netPaise = completed.reduce(
    (sum, booking) => sum + (booking.pricePaise - booking.platformFeePaise),
    0,
  )
  const firstName = (profile?.name || 'Riya').split(' ')[0]
  const nextBooking = upcoming[0]
  const completion = bookings.length ? Math.round((completed.length / bookings.length) * 100) : 0

  const handleDecline = async (booking: LiveBooking) => {
    const res = await fetch(apiUrl(`/bookings/${booking.id}/cancel`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Declined by interviewer', actor: 'interviewer' }),
    })
    if (!res.ok) {
      setFeedbackToast('Could not decline that booking.')
    } else {
      setBookings((prev) =>
        prev.map((item) => (item.id === booking.id ? { ...item, status: 'cancelled' } : item)),
      )
      update({}, `Declined booking ${booking.bookingRef}`)
      setFeedbackToast(`Booking ${booking.bookingRef} declined.`)
    }
    setTimeout(() => setFeedbackToast(''), 3000)
  }

  return (
    <>
      <Title
        eye="MONDAY, 16 JUNE"
        title={`Welcome back, ${firstName}.`}
        copy={
          nextBooking
            ? `${nextBooking.candidateName} · ${formatWhen(nextBooking.scheduledDate, nextBooking.scheduledTime)}`
            : 'Your next session is ready for preparation.'
        }
        action={<Btn onClick={() => go('calendar')}>Manage availability</Btn>}
      />
      {feedbackToast && (
        <div
          style={{
            background: 'var(--success-solid)',
            color: 'var(--text-inverse)',
            padding: '10px 16px',
            borderRadius: '12px',
            fontSize: 'var(--text-xs)',
            fontWeight: 600,
            marginBottom: '16px',
          }}
        >
          ✓ {feedbackToast}
        </div>
      )}
      <div className="verified-chip">
        <IIcon name="check" /> Verified interviewer <span>Profile live</span>
      </div>
      <div className="kpi-row interviewer-kpis">
        {[
          [String(upcoming.length), 'Upcoming sessions', 'Confirmed bookings'],
          [String(completed.length), 'Completed sessions', 'With scorecards'],
          [rating, 'Candidate rating', `${reviewCount} reviews`],
          [rupees(netPaise), 'Net earnings', 'Completed sessions'],
        ].map((x, i) => (
          <button
            type="button"
            onClick={() => go(i === 0 ? 'bookings' : i === 3 ? 'earnings' : 'reviews')}
            key={x[1]}
          >
            <span className={`kpi-icon k${i}`}>
              <IIcon name={['calendar', 'check', 'star', 'chart'][i]} />
            </span>
            <div>
              <strong>{x[0]}</strong>
              <b>{x[1]}</b>
              <small>{x[2]}</small>
            </div>
          </button>
        ))}
      </div>
      <div className="mentor-dashboard-grid">
        <section className="activity-chart">
          <div className="block-title">
            <div>
              <span className="label">SESSION ACTIVITY</span>
              <h2>{completed.length} completed</h2>
            </div>
            <select>
              <option>Last 30 days</option>
            </select>
          </div>
          <div>
            {[28, 45, 38, 65, 52, 78, 61, 85].map((h, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length static chart data that never reorders and may repeat values.
              <span style={{ height: `${h}%` }} key={i}>
                <i>{i + 1}</i>
              </span>
            ))}
          </div>
        </section>
        <section className="earning-donut">
          <span className="label">COMPLETION RATE</span>
          <div>
            <i />
            <strong>
              {completion}%<small>completed</small>
            </strong>
          </div>
          <p>
            {completed.length} completed · {bookings.length} total
          </p>
          <button type="button" onClick={() => go('earnings')}>
            View earnings <IIcon name="arrow" />
          </button>
        </section>
      </div>
      <section className="next-session-mentor">
        <div className="candidate-initial">
          {(nextBooking?.candidateName || 'IS')
            .split(' ')
            .map((part) => part[0])
            .join('')
            .slice(0, 2)}
        </div>
        <div>
          <span>
            NEXT SESSION
            {nextBooking
              ? ` · ${formatWhen(nextBooking.scheduledDate, nextBooking.scheduledTime).toUpperCase()}`
              : ''}
          </span>
          <h2>{nextBooking?.serviceName || 'No upcoming session'}</h2>
          <p>
            {nextBooking
              ? `Candidate: ${nextBooking.candidateName} · ${nextBooking.trackTitle} · ${nextBooking.durationMinutes} minutes`
              : 'New bookings appear here after a candidate reserves a slot.'}
          </p>
        </div>
        <div>
          <small>PREPARATION BRIEF SHARED</small>
          <button type="button" onClick={() => go('booking')}>
            Review booking
          </button>
          <button type="button" onClick={() => go('session')}>
            Open session room
          </button>
        </div>
      </section>
      <section className="booking-requests">
        <div className="block-title">
          <h2>Booking requests</h2>
          <button type="button" onClick={() => go('bookings')}>
            View all
          </button>
        </div>
        {upcoming.length === 0 ? (
          <p>
            No open booking requests. Confirmed sessions show up as soon as a candidate books you.
          </p>
        ) : (
          upcoming.map((booking) => (
            <div key={booking.id}>
              <span>
                {booking.candidateName
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)}
              </span>
              <b>{booking.candidateName}</b>
              <small>{booking.trackTitle}</small>
              <small>{formatWhen(booking.scheduledDate, booking.scheduledTime)}</small>
              <button type="button" onClick={() => handleDecline(booking)}>
                Decline
              </button>
              <button type="button" onClick={() => go('bookings')}>
                Open
              </button>
            </div>
          ))
        )}
      </section>
    </>
  )
}

function Bookings() {
  return <InterviewerScheduleManager viewMode="bookings" />
}

function BookingDetail({ go }: { go: (p: Page) => void }) {
  const [tab, setTab] = useState('Overview')
  const [rescheduled, setRescheduled] = useState(false)
  const [notes, setNotes] = useState('')
  const [toast, setToast] = useState('')

  const handleReschedule = () => {
    setRescheduled(true)
    setToast('Reschedule proposal sent to candidate for 20 June, 6:30 PM IST.')
    setTimeout(() => setToast(''), 4000)
  }

  return (
    <>
      <button type="button" className="back-link" onClick={() => go('bookings')}>
        ← Back to bookings
      </button>
      <Title
        eye={`BOOKING IS-2048 · ${rescheduled ? 'RESCHEDULE PROPOSED' : 'CONFIRMED'}`}
        title="Technical Mock Interview"
        copy={`Aarav S. · ${rescheduled ? '20 June 2025 · 6:30 PM IST' : '18 June 2025 · 6:00 PM IST'}`}
        action={<Btn onClick={() => go('session')}>Open session room</Btn>}
      />
      {toast && (
        <div
          style={{
            background: 'var(--success-solid)',
            color: 'var(--text-inverse)',
            padding: '10px 16px',
            borderRadius: '12px',
            fontSize: 'var(--text-xs)',
            fontWeight: 600,
            marginBottom: '16px',
          }}
        >
          ✓ {toast}
        </div>
      )}
      <div className="booking-detail mentor-detail">
        <section>
          <div className="app-tabs">
            {['Overview', 'Candidate Brief', 'Session Notes', 'Feedback'].map((x) => (
              <button
                type="button"
                className={tab === x ? 'active' : ''}
                onClick={() => setTab(x)}
                key={x}
              >
                {x}
              </button>
            ))}
          </div>
          <span className="private-label">VISIBLE ONLY FOR THIS BOOKED SESSION</span>
          <h2>{tab === 'Overview' ? 'Preparation goal' : tab}</h2>
          <p className="detail-copy">
            {tab === 'Overview'
              ? 'Practise explaining a final-year project, including architecture choices, personal contribution and one technical trade-off.'
              : tab === 'Candidate Brief'
                ? 'Target role: Software Engineer · Focus: Project Defence · Experience: Final-year student. Candidate shared résumé and project notes.'
                : tab === 'Session Notes'
                  ? 'Add private notes before or during the session. These are not visible to the candidate.'
                  : 'Feedback becomes available after the session ends.'}
          </p>
          <div className="shared-topics">
            {[
              'Project architecture',
              'Personal contribution',
              'Database choice',
              'Follow-up handling',
            ].map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
          <textarea
            className="private-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add private preparation notes…"
          />
        </section>
        <aside>
          <span>APPOINTMENT</span>
          <div className="detail-time">
            <span>
              <small>DATE</small>
              <b>{rescheduled ? '20 June' : '18 June'}</b>
            </span>
            <span>
              <small>TIME</small>
              <b>{rescheduled ? '6:30 PM' : '6:00 PM'}</b>
            </span>
            <span>
              <small>TIMEZONE</small>
              <b>IST</b>
            </span>
          </div>
          <div className="status-line">
            {['Booked', 'Confirmed', 'Session', 'Feedback'].map((x, i) => (
              <span className={i < 2 ? 'done' : ''} key={x}>
                <i>{i < 2 ? '✓' : i + 1}</i>
                {x}
              </span>
            ))}
          </div>
          <Btn onClick={() => go('session')}>Test and enter room</Btn>
          <Btn quiet onClick={handleReschedule}>
            Reschedule
          </Btn>
          <small>Payment and payout amounts shown in this prototype are sample data.</small>
        </aside>
      </div>
    </>
  )
}

function SessionRoom({ go }: { go: (p: Page) => void }) {
  const { profile, user } = useAuth()
  const [ended, setEnded] = useState(false)
  const [tab, setTab] = useState('Brief')
  const [roomId, setRoomId] = useState('practice-interview')
  const displayName = profile?.name || user?.user_metadata?.name || 'Interviewer'

  return (
    <div className="mentor-room">
      <header>
        <button type="button" className="app-logo" onClick={() => go('booking')}>
          <span>IS</span>
          <b>InterviewSetu</b>
        </button>
        <div>
          <b>Live interview</b>
          <span>
            Room{' '}
            <input
              value={roomId}
              onChange={(event) =>
                setRoomId(event.target.value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80))
              }
              className="w-40 border-b border-border bg-transparent text-xs text-ink"
              aria-label="Interview room code"
            />
          </span>
        </div>
      </header>
      <main>
        <section>
          <InterviewCall
            key={roomId}
            roomId={roomId || 'practice-interview'}
            name={String(displayName)}
            role="interviewer"
            onLeave={() => setEnded(true)}
          />
        </section>
        <aside>
          <div className="app-tabs">
            {['Brief', 'Rubric', 'Notes'].map((x) => (
              <button
                type="button"
                className={tab === x ? 'active' : ''}
                onClick={() => setTab(x)}
                key={x}
              >
                {x}
              </button>
            ))}
          </div>
          <span className="private-label">VISIBLE ONLY IN THIS SESSION</span>
          <h3>
            {tab === 'Brief'
              ? 'Candidate goal'
              : tab === 'Rubric'
                ? 'Question guide'
                : 'Private notes'}
          </h3>
          {tab === 'Brief' ? (
            <>
              <p>Explain project architecture and personal contribution clearly.</p>
              {['Project context', 'Technical decision', 'Trade-off', 'Outcome'].map((x) => (
                <div className="room-topic" key={x}>
                  <i />
                  {x}
                </div>
              ))}
            </>
          ) : tab === 'Rubric' ? (
            ['Relevance', 'Structure', 'Accuracy', 'Specificity', 'Communication'].map((x) => (
              <label className="rubric-mini" key={x}>
                {x}
                <select defaultValue="Strong">
                  <option>Needs practice</option>
                  <option>Developing</option>
                  <option>Strong</option>
                </select>
              </label>
            ))
          ) : (
            <textarea placeholder="Notes are private until explicitly included in feedback." />
          )}
        </aside>
      </main>
      {ended && (
        <div className="room-modal">
          <div>
            <h2>End this session?</h2>
            <p>The call will close and you’ll move to the feedback scorecard.</p>
            <Btn quiet onClick={() => setEnded(false)}>
              Continue session
            </Btn>
            <Btn onClick={() => go('feedback')}>End and write feedback</Btn>
          </div>
        </div>
      )}
    </div>
  )
}

function Feedback({ go }: { go: (p: Page) => void }) {
  const { update } = usePrototypeState()
  const [draft, setDraft] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [toast, setToast] = useState('')
  const [scores, setScores] = useState<Record<string, string>>({
    Relevance: 'Strong',
    'Answer structure': 'Developing',
    'Technical accuracy': 'Strong',
    Specificity: 'Developing',
    'Communication clarity': 'Strong',
    Reasoning: 'Developing',
  })

  const handleSaveDraft = () => {
    setToast('Feedback draft saved securely.')
    setTimeout(() => setToast(''), 3000)
  }

  if (submitted)
    return (
      <section className="feedback-success">
        <span>
          <IIcon name="check" />
        </span>
        <h1>Feedback submitted</h1>
        <p>The candidate-facing report is ready. Private notes remain private.</p>
        <Btn onClick={() => go('dashboard')}>Return to dashboard</Btn>
      </section>
    )

  return (
    <>
      <Title
        eye="POST-SESSION FEEDBACK"
        title="Aarav S. · Technical Mock"
        copy="Human review required · Candidate-facing unless marked private"
        action={
          <Btn quiet onClick={handleSaveDraft}>
            Save draft
          </Btn>
        }
      />
      {toast && (
        <div
          style={{
            background: 'var(--success-solid)',
            color: 'var(--text-inverse)',
            padding: '10px 16px',
            borderRadius: '12px',
            fontSize: 'var(--text-xs)',
            fontWeight: 600,
            marginBottom: '16px',
          }}
        >
          ✓ {toast}
        </div>
      )}
      <div className="feedback-layout">
        <section>
          <div className="feedback-note">
            Use specific evidence from the session. Scores follow the configured practice rubric and
            do not predict hiring outcomes.
          </div>
          {[
            'Relevance',
            'Answer structure',
            'Technical accuracy',
            'Specificity',
            'Communication clarity',
            'Reasoning',
          ].map((x) => (
            <div className="score-dimension" key={x}>
              <div>
                <h3>{x}</h3>
                <div>
                  {['Needs practice', 'Developing', 'Strong'].map((v) => (
                    <button
                      type="button"
                      className={scores[x] === v ? 'active' : ''}
                      onClick={() => setScores((s) => ({ ...s, [x]: v }))}
                      key={v}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <textarea placeholder={`Evidence for ${x.toLowerCase()}…`} />
            </div>
          ))}
          {['Strengths', 'Improvement areas', 'Suggested next practice'].map((x, i) => (
            <label className="feedback-text" key={x}>
              <span>{x} · Required</span>
              <textarea
                defaultValue={
                  draft
                    ? [
                        'You explained the project context clearly and responded calmly to follow-ups.',
                        'Name your individual decisions and quantify one outcome.',
                        'Retry the project explanation with a focus on one technical trade-off.',
                      ][i]
                    : ''
                }
              />
            </label>
          ))}
          <button type="button" className="ai-draft" onClick={() => setDraft(true)}>
            Draft summary with AI · Simulated — human review required
          </button>
          <label className="feedback-text private">
            <span>Private internal notes · Never sent to candidate</span>
            <textarea placeholder="Observations for platform records or personal memory..." />
          </label>
          <Btn
            onClick={() => {
              setSubmitted(true)
              update(
                { feedbackSubmitted: true, bookingStatus: 'completed' },
                'Interviewer submitted session feedback',
              )
            }}
          >
            Review and submit feedback <IIcon name="arrow" />
          </Btn>
        </section>
        <aside>
          <span>CANDIDATE REPORT PREVIEW</span>
          <h2>Session feedback</h2>
          <p>Technical Mock Interview · 18 June</p>
          <hr />
          <h3>Observed strengths</h3>
          <p>
            {draft
              ? 'You explained the project context clearly and responded calmly to follow-ups.'
              : 'Your comments will appear here.'}
          </p>
          <h3>Next improvement</h3>
          <p>
            {draft
              ? 'Name your individual decisions and quantify one outcome.'
              : 'Complete the required fields to preview.'}
          </p>
          <em>Private internal notes are excluded.</em>
        </aside>
      </div>
    </>
  )
}

function Calendar() {
  return <InterviewerScheduleManager viewMode="calendar" />
}

function SimplePage({ page }: { page: Page }) {
  const [toast, setToast] = useState('')
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null)
  const [replyModal, setReplyModal] = useState<string | null>(null)
  useEscapeKey(() => {
    setSelectedCandidate(null)
    setReplyModal(null)
  })
  const [replyText, setReplyText] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  const data: Record<string, [string, string, string]> = {
    candidates: [
      'CANDIDATE HISTORY',
      'Candidates you have interviewed',
      'Only authorised, session-shared data appears here.',
    ],
    profile: [
      'PROFILE MANAGER',
      'Your public profile',
      'Edit candidate-facing information and preview changes.',
    ],
    expertise: [
      'EXPERTISE & CATEGORIES',
      'Approved expertise',
      'Category changes may require new evidence and admin review.',
    ],
    services: [
      'PRICING & PACKAGES',
      'Your services',
      'Manage candidate-facing packages and illustrative pricing.',
    ],
    earnings: [
      'EARNINGS & PAYOUTS',
      'Earnings overview',
      'All amounts and transactions below are demo data.',
    ],
    reviews: [
      'REVIEWS & QUALITY',
      'Candidate feedback',
      'Respond professionally or report concerns for admin review.',
    ],
    notifications: [
      'NOTIFICATIONS',
      'Updates that need attention',
      'Booking requests, session reminders and payout updates.',
    ],
    settings: [
      'SETTINGS',
      'Interviewer preferences',
      'Account, timezone, privacy, recording, payouts and security.',
    ],
  }
  const [eye, title, copy] = data[page] || data.settings

  return (
    <>
      <Title
        eye={eye}
        title={title}
        copy={copy}
        action={
          page === 'services' ? (
            <Btn onClick={() => showToast('New service package modal opened.')}>+ Add service</Btn>
          ) : page === 'profile' ? (
            <Btn onClick={() => showToast('Profile changes published to directory.')}>
              Publish changes
            </Btn>
          ) : undefined
        }
      />
      {toast && (
        <div
          style={{
            background: 'var(--success-solid)',
            color: 'var(--text-inverse)',
            padding: '10px 16px',
            borderRadius: '12px',
            fontSize: 'var(--text-xs)',
            fontWeight: 600,
            marginBottom: '16px',
          }}
        >
          ✓ {toast}
        </div>
      )}
      {page === 'candidates' ? (
        <>
          <div className="privacy-banner">
            Candidate data is limited to booked interactions and information explicitly shared for
            those sessions.
          </div>
          <section className="mentor-booking-table">
            <header>
              <span>Candidate</span>
              <span>Last session</span>
              <span>Track</span>
              <span>Completed</span>
              <span>Status</span>
              <span />
            </header>
            {[
              ['Aarav S.', '18 Jun 2025', 'Software Engineering', '2', 'Feedback due'],
              ['Neha K.', '04 Jun 2025', 'Campus Placement', '1', 'Completed'],
              ['Vikram R.', '28 May 2025', 'Data Analytics', '3', 'Completed'],
            ].map((x) => (
              <div key={x[0]}>
                {x.map((v) => (
                  <span key={v}>{v}</span>
                ))}
                <button type="button" onClick={() => setSelectedCandidate(x[0])}>
                  View permitted history
                </button>
              </div>
            ))}
          </section>
          {selectedCandidate && (
            // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; Escape (useEscapeKey) closes it from the keyboard.
            <div
              className="room-modal"
              onMouseDown={(e) => e.target === e.currentTarget && setSelectedCandidate(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="history-modal-title"
                style={{ maxWidth: '500px' }}
              >
                <h2 id="history-modal-title">{selectedCandidate} — Session History</h2>
                <p style={{ marginTop: '8px' }}>
                  Candidate shared preparation focus: Final-year project architecture, personal
                  contribution justification, and system trade-offs.
                </p>
                <div
                  style={{
                    background: 'var(--surface-soft)',
                    padding: '12px',
                    borderRadius: '12px',
                    margin: '14px 0',
                    fontSize: 'var(--text-xs)',
                  }}
                >
                  <b>Previous Session:</b> Technical Mock (18 Jun 2025)
                  <br />
                  <b>Feedback Status:</b> Pending submission
                  <br />
                  <b>Shared Artifacts:</b> Resume (1.2 MB), GitHub Repository link
                </div>
                <Btn onClick={() => setSelectedCandidate(null)}>Close history</Btn>
              </div>
            </div>
          )}
        </>
      ) : page === 'profile' ? (
        <InterviewerProfileEditor />
      ) : page === 'expertise' ? (
        <div className="expertise-grid">
          {[
            ['Software Engineering', 'APPROVED', 'Frontend, backend, system design'],
            ['Project Defence', 'APPROVED', 'College placements and professional roles'],
            ['Data Analytics', 'PENDING', 'Evidence review required'],
          ].map((x) => (
            <section key={x[0]}>
              <span>{x[1]}</span>
              <h2>{x[0]}</h2>
              <p>{x[2]}</p>
              <button type="button" onClick={() => showToast(`${x[0]} category details opened.`)}>
                {x[1] === 'PENDING' ? 'View evidence request' : 'Manage category'}
              </button>
            </section>
          ))}
          <button
            type="button"
            className="add-category"
            onClick={() => showToast('Category request application submitted.')}
          >
            + Request another category
          </button>
        </div>
      ) : page === 'services' ? (
        <div className="services-grid">
          {[
            ['Technical Mock Interview', '45 min', '₹1,199', '₹959', 'Active'],
            ['Project Defence Focus', '30 min', '₹799', '₹639', 'Active'],
            ['Resume & Answer Review', '30 min', '₹699', '₹559', 'Draft'],
          ].map((x) => (
            <section key={x[0]}>
              <span>{x[4]}</span>
              <h2>{x[0]}</h2>
              <p>{x[1]} · 1:1 session</p>
              <dl>
                <dt>Candidate price</dt>
                <dd>{x[2]}</dd>
                <dt>Illustrative net</dt>
                <dd>{x[3]}</dd>
              </dl>
              <footer>
                <button type="button" onClick={() => showToast(`Previewing ${x[0]} service.`)}>
                  Preview
                </button>
                <button type="button" onClick={() => showToast(`Editing ${x[0]} package.`)}>
                  Edit
                </button>
                <button type="button" onClick={() => showToast(`${x[0]} package archived.`)}>
                  Archive
                </button>
              </footer>
            </section>
          ))}
        </div>
      ) : page === 'earnings' ? (
        <Earnings />
      ) : page === 'reviews' ? (
        <>
          <Reviews
            onReply={(name) => setReplyModal(name)}
            onReport={(name) =>
              showToast(`Report filed for review by ${name}. Sent to moderation.`)
            }
          />
          {replyModal && (
            // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; Escape (useEscapeKey) closes it from the keyboard.
            <div
              className="room-modal"
              onMouseDown={(e) => e.target === e.currentTarget && setReplyModal(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="reply-modal-title"
                style={{ maxWidth: '520px' }}
              >
                <h2 id="reply-modal-title">Reply to {replyModal}</h2>
                <p style={{ marginTop: '6px' }}>
                  Your reply will appear publicly under this candidate's review.
                </p>
                <textarea
                  style={{
                    width: '100%',
                    minHeight: '100px',
                    marginTop: '12px',
                    padding: '10px',
                    borderRadius: '10px',
                    border: '1px solid var(--brand-tint)',
                    fontSize: 'var(--text-xs)',
                  }}
                  placeholder="Write a professional, encouraging response..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <div
                  style={{
                    display: 'flex',
                    gap: '8px',
                    marginTop: '12px',
                    justifyContent: 'flex-end',
                  }}
                >
                  <Btn quiet onClick={() => setReplyModal(null)}>
                    Cancel
                  </Btn>
                  <Btn
                    onClick={() => {
                      showToast(`Reply published to ${replyModal}.`)
                      setReplyModal(null)
                      setReplyText('')
                    }}
                  >
                    Post public reply
                  </Btn>
                </div>
              </div>
            </div>
          )}
        </>
      ) : page === 'notifications' ? (
        <MentorNotifications />
      ) : (
        <MentorSettings onSave={() => showToast('Interviewer preferences saved successfully.')} />
      )}
    </>
  )
}

function Earnings() {
  const { user } = useAuth()
  const mentorId = user?.id || 'usr-mentor-1'
  const [bookings, setBookings] = useState<LiveBooking[]>([])

  useEffect(() => {
    loadBookings('interviewer', mentorId).then(setBookings)
  }, [mentorId])

  const gross = bookings.reduce((sum, booking) => sum + (booking.pricePaise || 0), 0)
  const fees = bookings.reduce((sum, booking) => sum + (booking.platformFeePaise || 0), 0)
  const settled = bookings.filter((booking) => booking.status === 'completed')
  const pending = bookings.filter((booking) => booking.status === 'confirmed')
  const net = settled.reduce(
    (sum, booking) => sum + (booking.pricePaise - booking.platformFeePaise),
    0,
  )
  const pendingNet = pending.reduce(
    (sum, booking) => sum + (booking.pricePaise - booking.platformFeePaise),
    0,
  )
  const rows = bookings.slice(0, 8)

  return (
    <>
      <div className="kpi-row">
        {[
          [rupees(gross), 'Gross earnings'],
          [rupees(fees), 'Platform fee'],
          [rupees(net), 'Net earnings'],
          [rupees(pendingNet), 'Pending payout'],
        ].map((x, i) => (
          <button type="button" key={x[1]} onClick={() => alert(`Filter applied for ${x[1]}`)}>
            <span className={`kpi-icon k${i}`}>
              <IIcon name="chart" />
            </span>
            <div>
              <strong>{x[0]}</strong>
              <b>{x[1]}</b>
              <small>From your bookings</small>
            </div>
          </button>
        ))}
      </div>
      <section className="payout-chart">
        <div className="block-title">
          <h2>Net earnings by week</h2>
          <button type="button" onClick={() => alert('Filter: Last 3 months')}>
            Last 3 months ⌄
          </button>
        </div>
        <div>
          {[35, 58, 44, 72, 65, 83].map((x, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length static chart data that never reorders and may repeat values.
            <span style={{ height: `${x}%` }} key={i}>
              <i>W{i + 1}</i>
            </span>
          ))}
        </div>
      </section>
      <section className="invoice-table">
        <div>
          <h2>Session payouts</h2>
          <span>{rows.length === 0 ? 'NO BOOKINGS YET' : `${rows.length} SHOWN`}</span>
        </div>
        <header>
          <span>Date</span>
          <span>Booking</span>
          <span>Gross</span>
          <span>Net</span>
          <span>Status</span>
        </header>
        {rows.length === 0 ? (
          <div>
            <span>No paid sessions yet. Completed bookings will list their payout here.</span>
          </div>
        ) : (
          rows.map((booking) => (
            <div key={booking.id}>
              <span>{formatWhen(booking.scheduledDate, booking.scheduledTime)}</span>
              <span>{booking.bookingRef}</span>
              <span>{rupees(booking.pricePaise)}</span>
              <span>{rupees(booking.pricePaise - booking.platformFeePaise)}</span>
              <span>{booking.status}</span>
            </div>
          ))
        )}
      </section>
    </>
  )
}

function Reviews({
  onReply,
  onReport,
}: {
  onReply: (name: string) => void
  onReport: (name: string) => void
}) {
  const { user } = useAuth()
  const mentorId = user?.id || 'usr-mentor-1'
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    technicalAverage: 0,
    communicationAverage: 0,
  })
  const [reviews, setReviews] = useState<
    { id: string; candidateName: string; rating: number; reviewText: string }[]
  >([])

  useEffect(() => {
    loadJson<{
      stats?: {
        averageRating: number
        totalReviews: number
        technicalAverage: number
        communicationAverage: number
      }
      data?: { id: string; candidateName: string; rating: number; reviewText: string }[]
    }>(`/mentors/${mentorId}/reviews`).then((json) => {
      if (!json) return
      if (json.stats) setStats(json.stats)
      if (Array.isArray(json.data)) setReviews(json.data)
    })
  }, [mentorId])

  const cards = reviews.length
    ? reviews.map(
        (review) => [review.candidateName, `${review.rating}/5`, review.reviewText] as const,
      )
    : []

  return (
    <>
      <section className="review-summary">
        <div>
          <strong>{stats.totalReviews ? stats.averageRating : '—'}</strong>
          <span>
            {stats.totalReviews
              ? `Average from ${stats.totalReviews} reviews`
              : 'No published reviews yet'}
          </span>
        </div>
        {[
          ['Technical', stats.totalReviews ? String(stats.technicalAverage) : '—'],
          ['Communication', stats.totalReviews ? String(stats.communicationAverage) : '—'],
          ['Overall', stats.totalReviews ? String(stats.averageRating) : '—'],
        ].map((x) => (
          <div key={x[0]}>
            <b>{x[1]}</b>
            <span>{x[0]}</span>
          </div>
        ))}
      </section>
      {cards.length === 0 ? (
        <section className="review-card">
          <div>
            <h3>Reviews appear after a completed session</h3>
            <p>Candidates can leave a rating once their booking is finished.</p>
          </div>
        </section>
      ) : (
        cards.map((x) => (
          <section className="review-card" key={x[2]}>
            <div className="candidate-initial">
              {x[0]
                .split(' ')
                .map((v) => v[0])
                .join('')}
            </div>
            <div>
              <span>PUBLISHED REVIEW · {x[1]}</span>
              <h3>{x[0]}</h3>
              <p>{x[2]}</p>
              <button type="button" onClick={() => onReply(x[0])}>
                Write public response
              </button>
              <button type="button" onClick={() => onReport(x[0])}>
                Report for moderation
              </button>
            </div>
          </section>
        ))
      )}
    </>
  )
}

function MentorNotifications() {
  const { user } = useAuth()
  const [items, setItems] = useState<
    { title: string; desc: string; time: string; read: boolean }[]
  >([
    {
      title: 'Booking alerts',
      desc: 'New reservations show here when a candidate books you.',
      time: 'Today',
      read: false,
    },
  ])

  useEffect(() => {
    loadNotifications(user?.id || 'usr-mentor-1').then((notes: AppNotification[]) => {
      if (notes.length === 0) return
      setItems(
        notes.map((note) => ({
          title: note.title,
          desc: note.message,
          time: note.createdAt ? new Date(note.createdAt).toLocaleString('en-IN') : 'Recent',
          read: Boolean(note.isRead),
        })),
      )
    })
  }, [user?.id])

  return (
    <section className="mentor-notifications">
      {items.map((x, i) => (
        <button
          type="button"
          className={x.read ? 'read' : ''}
          key={x.title}
          onClick={() =>
            setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, read: true } : it)))
          }
        >
          <span>
            <IIcon name={i === 0 ? 'card' : i === 3 ? 'chart' : 'bell'} />
          </span>
          <div>
            <b>{x.title}</b>
            <p>{x.desc}</p>
            <small>{x.time}</small>
          </div>
          <IIcon name="arrow" />
        </button>
      ))}
      <Btn quiet onClick={() => setItems((prev) => prev.map((it) => ({ ...it, read: true })))}>
        Mark all as read
      </Btn>
    </section>
  )
}

function MentorSettings({ onSave }: { onSave: () => void }) {
  const { user } = useAuth()
  const [tab, setTab] = useState('Account')
  return (
    <div className="settings-layout">
      <aside>
        {[
          'Account',
          'Appearance',
          'Notifications',
          'Timezone',
          'Availability defaults',
          'Privacy',
          'Profile visibility',
          'Recording preferences',
          'Payout settings',
          'Security',
        ].map((x) => (
          <button
            type="button"
            className={tab === x ? 'active' : ''}
            onClick={() => setTab(x)}
            key={x}
          >
            {x}
          </button>
        ))}
      </aside>
      <section>
        <span className="label">{tab.toUpperCase()}</span>
        <h2>{tab}</h2>
        {tab === 'Appearance' ? (
          <AppearanceSettings />
        ) : tab === 'Notifications' ? (
          <NotificationPreferencesCard userId={user?.id || 'usr-mentor-1'} />
        ) : (
          <>
            <div className="setting-toggles">
              {[
                'Booking and session reminders',
                'Candidate preparation brief access',
                'Save private session notes',
                tab === 'Recording preferences'
                  ? 'Allow recording request (consent still required)'
                  : 'Email security alerts',
              ].map((x, i) => (
                <label key={x}>
                  <span>
                    <b>{x}</b>
                    <small>
                      {x.includes('recording')
                        ? 'Recording remains off until every participant consents.'
                        : 'Changes apply to your interviewer workspace.'}
                    </small>
                  </span>
                  <input type="checkbox" defaultChecked={i < 3} />
                </label>
              ))}
            </div>
            <div className="save-row">
              <Btn onClick={onSave}>Save preferences</Btn>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default function InterviewerApp({ exit }: { exit: () => void }) {
  const { data, update } = usePrototypeState()
  const { profile } = useAuth()
  const verification = profile?.interviewer_profile?.verificationStatus
  const alreadyIn =
    data.interviewerStatus === 'approved' ||
    verification === 'approved' ||
    verification === 'submitted' ||
    verification === 'under_review'
  const [approved, setApproved] = useState(alreadyIn)
  const [page, setPage] = useState<Page>('dashboard')

  useEffect(() => {
    if (alreadyIn) setApproved(true)
  }, [alreadyIn])

  if (!approved)
    return (
      <Application
        finish={() => {
          setApproved(true)
          update({ interviewerStatus: 'approved' }, 'Prototype interviewer workspace approved')
        }}
        exit={exit}
      />
    )
  if (page === 'session') return <SessionRoom go={setPage} />
  const view =
    page === 'dashboard' ? (
      <Dashboard go={setPage} />
    ) : page === 'bookings' ? (
      <Bookings />
    ) : page === 'booking' ? (
      <BookingDetail go={setPage} />
    ) : page === 'feedback' ? (
      <Feedback go={setPage} />
    ) : page === 'calendar' ? (
      <Calendar />
    ) : (
      <SimplePage page={page} />
    )
  return (
    <Shell page={page} setPage={setPage} exit={exit}>
      {view}
    </Shell>
  )
}
