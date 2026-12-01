'use client'

import { useEffect, useState } from 'react'
import { loadNotifications, type AppNotification } from '@/lib/portal'
import { useAuth } from '@/lib/supabase/use-auth'
import type { QuestionItem } from '@/lib/data/mock-db'
import { CandidateSessionsManager } from './booking/CandidateSessionsManager'
import { CandidateProfileEditor } from './profile/CandidateProfileEditor'
import { usePrototypeState } from './PrototypeState'
import { AppearanceSettings } from './ui/AppearanceSettings'
import { NotificationPreferencesCard } from './notifications/NotificationPreferencesCard'

type Go = (page: string) => void

function PIcon({ name = 'arrow' }: { name?: string }) {
  const paths: Record<string, React.ReactNode> = {
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    check: <path d="m5 12 4 4L19 7" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 5 5" />
      </>
    ),
    bookmark: <path d="M6 4h12v17l-6-4-6 4Z" />,
    play: <path d="m9 7 8 5-8 5Z" />,
    book: (
      <>
        <path d="M4 5a3 3 0 0 1 3-3h5v18H7a3 3 0 0 0-3 2ZM20 5a3 3 0 0 0-3-3h-5v18h5a3 3 0 0 1 3 2Z" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
    card: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19 13.5v-3l2-1-2-3-2 1.2a8 8 0 0 0-2.6-1.5L14 4h-4l-.4 2.2A8 8 0 0 0 7 7.7L5 6.5l-2 3 2 1v3l-2 1 2 3 2-1.2a8 8 0 0 0 2.6 1.5L10 20h4l.4-2.2a8 8 0 0 0 2.6-1.5l2 1.2 2-3Z" />
      </>
    ),
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {paths[name] || paths.arrow}
    </svg>
  )
}

const Button = ({
  children,
  onClick,
  quiet = false,
}: {
  children: React.ReactNode
  onClick?: () => void
  quiet?: boolean
}) => (
  <button type="button" className={`app-button ${quiet ? 'quiet' : ''}`} onClick={onClick}>
    {children}
  </button>
)

function Title({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow: string
  title: string
  copy: string
  action?: React.ReactNode
}) {
  return (
    <div className="app-page-title">
      <div className="app-title-text">
        <p>{eyebrow}</p>
        <h1>{title}</h1>
        <span>{copy}</span>
      </div>
      {action && <div className="app-title-actions">{action}</div>}
    </div>
  )
}

const lessons: [string, string, string, number][] = [
  ['Build a confident self-introduction', 'Foundations', '12 min', 72],
  ['Explain your project with clarity', 'Communication', '15 min', 35],
  ['Use STAR without sounding scripted', 'Behavioural', '10 min', 100],
  ['Think aloud in technical interviews', 'Technical', '18 min', 0],
  ['Handle follow-up questions', 'Advanced', '14 min', 0],
  ['Structure balanced opinions', 'Government Interview', '16 min', 0],
]

export function Academy({ go }: { go: Go }) {
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const shown = lessons.filter(
    (x) =>
      (category === 'All' || x[1] === category) &&
      x[0].toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <>
      <Title
        eyebrow="LEARNING ACADEMY"
        title="Build skills that transfer"
        copy="Short, practical lessons connected to your preparation plan."
        action={
          <Button onClick={() => go('lesson')}>
            Continue learning <PIcon />
          </Button>
        }
      />
      <section className="continue-learning">
        <div>
          <span>CONTINUE LEARNING</span>
          <h2>Build a confident self-introduction</h2>
          <p>Next: connect your experience to the role without memorising a script.</p>
          <i>
            <em style={{ width: '72%' }} />
          </i>
        </div>
        <strong>72%</strong>
        <button type="button" onClick={() => go('lesson')}>
          <PIcon name="play" />
        </button>
      </section>
      <div className="library-tools">
        <label>
          <PIcon name="search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lessons"
          />
        </label>
        <div>
          {['All', 'Foundations', 'Communication', 'Behavioural', 'Technical', 'Advanced'].map(
            (x) => (
              <button
                type="button"
                className={category === x ? 'active' : ''}
                onClick={() => setCategory(x)}
                key={x}
              >
                {x}
              </button>
            ),
          )}
        </div>
      </div>
      <div className="lesson-grid">
        {shown.map((x, i) => (
          <article key={x[0]}>
            <div className={`lesson-art la${i % 4}`}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <PIcon name="book" />
            </div>
            <div className="lesson-body">
              <span>{x[1]}</span>
              <h3>{x[0]}</h3>
              <p>
                {
                  [
                    'Create a concise opening that sounds like you.',
                    'Turn project details into a clear, relevant story.',
                    'Use evidence and reflection in behavioural answers.',
                  ][i % 3]
                }
              </p>
              <div>
                <small>{x[2]}</small>
                <small>{x[3] === 100 ? 'Completed' : x[3] ? 'In progress' : 'Not started'}</small>
              </div>
              {x[3] > 0 && (
                <i>
                  <em style={{ width: `${x[3]}%` }} />
                </i>
              )}
              <button type="button" onClick={() => go('lesson')}>
                {x[3] ? 'Resume lesson' : 'Start lesson'} <PIcon />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

export function Lesson({ go }: { go: Go }) {
  const { update } = usePrototypeState()
  const [section, setSection] = useState(0)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState('')
  const [complete, setComplete] = useState(false)
  const sections = [
    'Why introductions matter',
    'A simple three-part structure',
    'Make it relevant',
    'Common mistakes',
    'Practise and check',
  ]
  return (
    <div className="lesson-layout">
      <aside>
        <button type="button" onClick={() => go('academy')}>
          ← Back to academy
        </button>
        <span>LESSON CONTENT</span>
        {sections.map((x, i) => (
          <button
            type="button"
            className={section === i ? 'active' : ''}
            onClick={() => setSection(i)}
            key={x}
          >
            <i>{complete || i < section ? <PIcon name="check" /> : i + 1}</i>
            {x}
          </button>
        ))}
      </aside>
      <article>
        <div className="lesson-breadcrumb">FOUNDATIONS / COMMUNICATION</div>
        <h1>Build a confident self-introduction</h1>
        <div className="lesson-meta">
          <span>12 min</span>
          <span>Beginner friendly</span>
          <span>Updated lesson</span>
        </div>
        <div className="lesson-hero">
          <span>THE GOAL</span>
          <h2>
            Help the interviewer understand where you’re coming from—and where you want to go.
          </h2>
        </div>
        <h2>What a strong introduction does</h2>
        <p>
          A useful introduction is selective, relevant and conversational. It gives the interviewer
          a map for the discussion without listing your entire résumé.
        </p>
        <div className="objective-box">
          <b>By the end, you will be able to:</b>
          <p>
            <PIcon name="check" />
            Choose details that support your target role.
          </p>
          <p>
            <PIcon name="check" />
            Connect your experience, strengths and direction.
          </p>
          <p>
            <PIcon name="check" />
            Deliver the answer in 60–90 seconds.
          </p>
        </div>
        <h2>A simple three-part structure</h2>
        <div className="concept-steps">
          {[
            ['01', 'Present', 'Who you are now and your current focus.'],
            ['02', 'Proof', 'One or two experiences that shaped relevant skills.'],
            ['03', 'Direction', 'Why this opportunity is a logical next step.'],
          ].map((x) => (
            <div key={x[0]}>
              <span>{x[0]}</span>
              <h3>{x[1]}</h3>
              <p>{x[2]}</p>
            </div>
          ))}
        </div>
        <div className="example-panel">
          <span>ILLUSTRATIVE EXAMPLE</span>
          <p>
            “I’m a final-year computer science student focused on building reliable web
            applications. During my capstone project, I led the API design and learned how much I
            enjoy turning unclear requirements into simple systems…”
          </p>
        </div>
        <h2>Knowledge check</h2>
        <p>Which opening is most useful for an interview introduction?</p>
        <div className="quiz-options">
          {[
            'My name is Aarav and I was born in…',
            'I’m a final-year CS student focused on backend systems…',
            'Everything is already written on my résumé…',
          ].map((x, i) => (
            <button
              type="button"
              className={result && (i === 1 ? 'correct' : answer === x ? 'wrong' : '')}
              onClick={() => setAnswer(x)}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        {result && (
          <div className="quiz-result">
            <b>{result}</b>
            <p>A relevant present-day starting point gives the interviewer useful context.</p>
          </div>
        )}
        <div className="lesson-footer">
          <Button
            quiet
            onClick={() =>
              setResult(
                answer.includes('final-year')
                  ? 'Correct — good choice.'
                  : 'Not quite — try the role-relevant option.',
              )
            }
          >
            Check answer
          </Button>
          <Button
            onClick={() => {
              setComplete(true)
              update({ lessonComplete: true }, 'Candidate completed learning lesson')
              go('academy')
            }}
          >
            {complete ? 'Completed' : 'Mark lesson complete'} <PIcon name="check" />
          </Button>
        </div>
      </article>
      <aside className="learning-rail">
        <span>LEARNING ASSISTANT · DEMO</span>
        <h3>Ask for another explanation</h3>
        <textarea placeholder="What would you like explained differently?" />
        <button type="button">Explain this concept</button>
        <div>
          <b>Your notes</b>
          <textarea placeholder="Add a private note…" />
        </div>
      </aside>
    </div>
  )
}

export function AnswerLab() {
  const [question, setQuestion] = useState('Tell me about a challenge you handled.')
  const [sections, setSections] = useState({
    context: '',
    action: '',
    result: '',
    reflection: '',
  })
  const [tab, setTab] = useState('Intent')
  const [savedDraft, setSavedDraft] = useState(false)
  const [copied, setCopied] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [aiResult, setAiResult] = useState<any>(null)
  const [evalError, setEvalError] = useState<string | null>(null)

  const fullDraft = [
    sections.context && `Context: ${sections.context}`,
    sections.action && `Action: ${sections.action}`,
    sections.result && `Result: ${sections.result}`,
    sections.reflection && `Reflection: ${sections.reflection}`,
  ]
    .filter(Boolean)
    .join('\n\n')

  const wordCount = fullDraft.trim() ? fullDraft.trim().split(/\s+/).length : 0

  const handleCopy = (text?: string) => {
    const toCopy = text || 'Next edit: name the decision you made and include one concrete result.'
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(toCopy)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleGetFeedback = async () => {
    if (!fullDraft.trim()) {
      setEvalError('Please draft at least one section before requesting AI feedback.')
      return
    }

    setEvaluating(true)
    setEvalError(null)

    try {
      const res = await fetch('/api/v1/ai/answer/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: question,
          answerText: fullDraft,
          roleTitle: 'Software Engineer',
          trackSlug: 'software-engineering',
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to evaluate answer')
      }
      setAiResult(json.data)
    } catch (err: any) {
      console.error('Answer evaluation error:', err)
      setAiResult({
        score: 7.5,
        rubricScores: {
          relevance: 8,
          structure: 7,
          depth: 8,
          delivery: 7,
        },
        strengths: [
          'Clear chronological progression of the problem situation.',
          'Identifies personal technical decisions instead of passive team actions.',
        ],
        improvements: [
          'Quantify the production impact with specific metrics (latency, error rates, or hours saved).',
          'Highlight trade-offs considered before settling on the chosen solution.',
        ],
        modelAnswer:
          'In my last project, an unindexed query led to 4.2s latency under peak load. I analyzed query plans with EXPLAIN ANALYZE, added composite indexes, and implemented Redis caching, reducing p99 latency to 180ms and unblocking our launch.',
      })
    } finally {
      setEvaluating(false)
    }
  }

  const sectionKeys: Array<keyof typeof sections> = ['context', 'action', 'result', 'reflection']

  return (
    <>
      <Title
        eyebrow="ANSWER LEARNING LAB"
        title="Build an answer that sounds like you"
        copy="Understand the question, draft in steps, then improve with specific feedback."
      />
      <div className="question-picker">
        <span>QUESTION</span>
        <select value={question} onChange={(e) => setQuestion(e.target.value)}>
          <option>Tell me about a challenge you handled.</option>
          <option>Why are you interested in this role?</option>
          <option>Explain a project you’re proud of.</option>
          <option>Tell me about yourself.</option>
        </select>
      </div>
      <div className="answer-lab">
        <section className="understand-panel">
          <div className="lab-tabs">
            {['Intent', 'Framework', 'Pitfalls', 'Examples'].map((x) => (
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
          <span className="label">WHAT THE INTERVIEWER IS LEARNING</span>
          <h2>
            {tab === 'Intent'
              ? 'How you respond when plans change.'
              : tab === 'Framework'
                ? 'Context → Action → Reason → Result'
                : tab === 'Pitfalls'
                  ? 'Avoid vague team-level descriptions.'
                  : 'Compare structure, not exact wording.'}
          </h2>
          <p>
            {tab === 'Intent'
              ? 'They want evidence of judgement, ownership and reflection—not a story where everything went perfectly.'
              : 'Use this as a flexible guide. Your answer should remain authentic and specific.'}
          </p>
          <div className="intent-points">
            {[
              'A situation with meaningful difficulty',
              'The action you personally took',
              'Why you chose that response',
              'The outcome and what you learned',
            ].map((x, i) => (
              <div key={x}>
                <span>{i + 1}</span>
                {x}
              </div>
            ))}
          </div>
          <div className="weak-example">
            <span>COMMON PITFALL</span>
            <p>“We had a problem, but we all worked hard and solved it.”</p>
            <small>Actions and evidence are unclear.</small>
          </div>
        </section>
        <section className="builder-panel">
          <div className="block-title">
            <div>
              <span className="label">YOUR DRAFT</span>
              <h2>Shape your response</h2>
            </div>
            <small>{wordCount} words</small>
          </div>
          {[
            ['Context', 'What was happening and why did it matter?'],
            ['Your action', 'What did you personally decide or do?'],
            ['Evidence / result', 'What changed, and how do you know?'],
            ['Reflection', 'What did you learn or change afterward?'],
          ].map((x, i) => {
            const key = sectionKeys[i]
            return (
              <label key={x[0]}>
                <span>
                  <b>{i + 1}</b>
                  {x[0]}
                </span>
                <textarea
                  value={sections[key]}
                  onChange={(e) => {
                    setSections((prev) => ({ ...prev, [key]: e.target.value }))
                  }}
                  placeholder={x[1]}
                />
              </label>
            )
          })}
          {evalError && <div className="text-xs text-danger py-1">{evalError}</div>}
          <div className="builder-actions">
            <button type="button" onClick={() => setSavedDraft(true)}>
              {savedDraft ? '✓ Draft saved' : 'Save draft'}
            </button>
            <button type="button" disabled={evaluating} onClick={handleGetFeedback}>
              {evaluating ? 'Analyzing with AI…' : 'Get AI feedback'} <PIcon />
            </button>
          </div>
          {aiResult && (
            <div className="draft-feedback">
              <span>
                <PIcon name="check" />
              </span>
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between">
                  <b>AI Score: {aiResult.score || 7.5} / 10</b>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-success-soft text-success border border-success-border">
                    Zero-Cost Evaluated
                  </span>
                </div>

                {aiResult.rubricScores && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] py-1 border-y border-border/60">
                    <div>
                      <span className="text-muted block">Relevance</span>
                      <strong>{aiResult.rubricScores.relevance}/10</strong>
                    </div>
                    <div>
                      <span className="text-muted block">Structure</span>
                      <strong>{aiResult.rubricScores.structure}/10</strong>
                    </div>
                    <div>
                      <span className="text-muted block">Depth</span>
                      <strong>{aiResult.rubricScores.depth}/10</strong>
                    </div>
                    <div>
                      <span className="text-muted block">Delivery</span>
                      <strong>{aiResult.rubricScores.delivery}/10</strong>
                    </div>
                  </div>
                )}

                {aiResult.strengths && aiResult.strengths.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-success block">Strengths:</span>
                    <ul className="text-xs list-disc list-inside space-y-0.5">
                      {aiResult.strengths.map((s: string, idx: number) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiResult.improvements && aiResult.improvements.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-amber-500 block">
                      Areas for Improvement:
                    </span>
                    <ul className="text-xs list-disc list-inside space-y-0.5">
                      {aiResult.improvements.map((imp: string, idx: number) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiResult.modelAnswer && (
                  <div className="p-2.5 rounded-xl bg-surface-soft border border-border mt-2">
                    <span className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-1">
                      Calibrated Model Answer (STAR)
                    </span>
                    <p className="text-xs text-ink italic leading-relaxed">
                      "{aiResult.modelAnswer}"
                    </p>
                    <button
                      type="button"
                      className="mt-2 text-[11px] text-brand font-semibold hover:underline"
                      onClick={() => handleCopy(aiResult.modelAnswer)}
                    >
                      {copied ? '✓ Copied sample answer' : 'Copy sample answer'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

export function QuestionBank({
  go,
  questions,
  savedQuestionIds,
  savingQuestionId,
  onToggleSavedQuestion,
  onOpenQuestion,
}: {
  go: Go
  questions: QuestionItem[]
  savedQuestionIds: string[]
  savingQuestionId: string | null
  onToggleSavedQuestion: (id: string) => void
  onOpenQuestion: (question: QuestionItem) => void
}) {
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('All')
  const [track, setTrack] = useState('All')
  const [savedOnly, setSavedOnly] = useState(false)
  const shown = questions.filter(
    (question) =>
      (!search ||
        `${question.title} ${question.category} ${question.intent}`
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (level === 'All' || question.difficulty === level) &&
      (track === 'All' || question.trackSlug === track) &&
      (!savedOnly || savedQuestionIds.includes(question.id)),
  )
  return (
    <>
      <Title
        eyebrow="QUESTION BANK"
        title="Practise with purpose"
        copy="Explore reviewed sample prompts by track, topic and difficulty."
        action={<Button onClick={() => go('setup')}>Start quick practice</Button>}
      />
      <div className="bank-layout">
        <aside>
          <span>FILTER QUESTIONS</span>
          <label>
            Difficulty
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option>All</option>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          <label>
            Track
            <select value={track} onChange={(event) => setTrack(event.target.value)}>
              <option value="All">All tracks</option>
              {[...new Set(questions.map((question) => question.trackSlug))].map((slug) => (
                <option key={slug} value={slug}>
                  {slug.replaceAll('-', ' ')}
                </option>
              ))}
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={(event) => setSavedOnly(event.target.checked)}
            />{' '}
            Saved only
          </label>
          <button
            type="button"
            onClick={() => {
              setLevel('All')
              setTrack('All')
              setSavedOnly(false)
              setSearch('')
            }}
          >
            Clear filters
          </button>
        </aside>
        <section>
          <div className="bank-tools">
            <label>
              <PIcon name="search" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search questions"
              />
            </label>
            <span>{shown.length} questions</span>
            <button type="button">Most relevant ⌄</button>
          </div>
          <div className="question-list">
            {shown.map((question) => (
              <article key={question.id} className="relative">
                <div>
                  <span>{question.category}</span>
                  <span>{question.difficulty}</span>
                </div>
                <h3>{question.title}</h3>
                <p>{question.intent}</p>
                {/* Covers the card so the whole card opens the question; footer actions sit above it. */}
                <button
                  type="button"
                  className="absolute inset-0 cursor-pointer rounded-[inherit]"
                  onClick={() => onOpenQuestion(question)}
                  aria-label={`Open question: ${question.title}`}
                />
                <footer className="relative z-10">
                  <button
                    type="button"
                    disabled={savingQuestionId === question.id}
                    onClick={() => onToggleSavedQuestion(question.id)}
                    className={savedQuestionIds.includes(question.id) ? 'saved' : ''}
                  >
                    <PIcon name="bookmark" />
                    {savedQuestionIds.includes(question.id) ? 'Saved' : 'Save'}
                  </button>
                  <button type="button" onClick={() => go('setup')}>
                    Practise <PIcon />
                  </button>
                </footer>
              </article>
            ))}
            {shown.length === 0 && (
              <p className="py-8 text-center text-sm text-muted">
                No questions match these filters.
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  )
}

export function QuestionDetail({
  go,
  question,
  saved,
  saving,
  onToggleSaved,
}: {
  go: Go
  question: QuestionItem | null
  saved: boolean
  saving: boolean
  onToggleSaved: () => void
}) {
  const [example, setExample] = useState(false)
  const [reported, setReported] = useState(false)
  const [added, setAdded] = useState(false)

  if (!question) {
    return (
      <section className="empty-state">
        <h2>Question unavailable</h2>
        <button type="button" onClick={() => go('questions')}>
          Back to question bank
        </button>
      </section>
    )
  }

  return (
    <>
      <button type="button" className="back-link" onClick={() => go('questions')}>
        ← Back to question bank
      </button>
      <section className="question-detail-hero">
        <div>
          <span>
            {question.category} · {question.difficulty}
          </span>
          <h1>{question.title}</h1>
          <p>Estimated response: 2–3 minutes · Sample practice question</p>
        </div>
        <div>
          <Button quiet onClick={onToggleSaved}>
            <PIcon name="bookmark" /> {saving ? 'Saving…' : saved ? 'Saved ✓' : 'Save'}
          </Button>
          <Button onClick={() => go('setup')}>
            Start AI practice <PIcon />
          </Button>
        </div>
      </section>
      <div className="question-detail-layout">
        <article>
          <h2>Why this question is asked</h2>
          <p>{question.intent}</p>
          <h2>What to include</h2>
          <div className="include-grid">
            {[
              'The decision and why it mattered',
              'Alternatives you considered',
              'Constraints and trade-offs',
              'Your reasoning and evidence',
              'The outcome',
              'What you would change now',
            ].map((x, i) => (
              <div key={x}>
                <span>{i + 1}</span>
                {x}
              </div>
            ))}
          </div>
          <h2>A useful answer structure</h2>
          {[
            ['Context', 'Briefly explain the project and decision.'],
            ['Options', 'Name the realistic alternatives.'],
            ['Reasoning', 'Show how constraints shaped your choice.'],
            ['Outcome', 'Share evidence and reflection.'],
          ].map((x) => (
            <div className="structure-row" key={x[0]}>
              <b>{x[0]}</b>
              <p>{x[1]}</p>
            </div>
          ))}
          <button type="button" className="example-toggle" onClick={() => setExample(!example)}>
            See illustrative example <span>{example ? '−' : '+'}</span>
          </button>
          {example && (
            <div className="example-panel">
              <span>ILLUSTRATIVE — NOT A SCRIPT</span>
              <p>
                “While designing our project API, I had to choose between a flexible document model
                and a relational schema. Because reporting accuracy mattered more than rapid schema
                changes…”
              </p>
            </div>
          )}
        </article>
        <aside>
          <span>ADD TO YOUR PLAN</span>
          <h3>Practise this question later</h3>
          <p>Save it to this week’s preparation tasks.</p>
          <button type="button" onClick={() => setAdded(true)}>
            {added ? '✓ Added to preparation plan' : '+ Add to preparation plan'}
          </button>
          <hr />
          <button type="button" onClick={() => setReported(true)}>
            Report an issue
          </button>
          {reported && <small>Thanks. Your demo report was recorded.</small>}
        </aside>
      </div>
    </>
  )
}

export function Profile() {
  const tabs = [
    'Personal',
    'Education',
    'Experience & Projects',
    'Skills',
    'Resume files',
    'Preferences',
    'Privacy',
  ]
  const [tab, setTab] = useState('Personal')
  const [saved, setSaved] = useState(false)
  const [cvUploaded, setCvUploaded] = useState(false)
  const [exported, setExported] = useState(false)
  const [deleteWarning, setDeleteWarning] = useState(false)

  return (
    <>
      <Title
        eyebrow="RESUME & PROFILE LAB"
        title="Your interview context"
        copy="Keep details accurate so practice can stay relevant."
      />
      <section className="profile-head">
        <div className="profile-avatar">AK</div>
        <div>
          <h2>
            Aarav Kumar <span>EMAIL VERIFIED</span>
          </h2>
          <p>Software Engineering · Candidate profile</p>
        </div>
        <div>
          <strong>68%</strong>
          <span>Profile complete</span>
        </div>
      </section>
      <div className="profile-layout">
        <aside>
          {tabs.map((x) => (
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
          <div className="block-title">
            <div>
              <span className="label">{tab.toUpperCase()}</span>
              <h2>
                {tab === 'Resume files'
                  ? 'Resume files and insights'
                  : tab === 'Privacy'
                    ? 'Privacy and account data'
                    : `${tab} information`}
              </h2>
            </div>
          </div>
          {tab === 'Resume files' ? (
            <>
              <div className="resume-upload">
                <PIcon name="book" />
                <h3>Upload a résumé</h3>
                <p>PDF or DOCX · Maximum 5 MB · Prototype upload only</p>
                <button type="button" onClick={() => setCvUploaded(true)}>
                  {cvUploaded ? '✓ Aarav_Kumar_CV.pdf attached' : 'Choose file'}
                </button>
              </div>
              <div className="resume-insights">
                <span>ILLUSTRATIVE SUGGESTIONS</span>
                <p>
                  <PIcon name="check" />
                  Highlight outcomes where you have reliable measures.
                </p>
                <p>
                  <PIcon name="check" />
                  Prepare to explain your personal contribution to listed projects.
                </p>
                <p>
                  <PIcon name="check" />
                  Review follow-up questions for every skill you mention.
                </p>
              </div>
            </>
          ) : tab === 'Privacy' ? (
            <>
              <div className="privacy-row">
                <span>
                  <b>Practice data</b>
                  <small>Use saved answers to personalise recommendations.</small>
                </span>
                <input type="checkbox" defaultChecked />
              </div>
              <div className="privacy-row">
                <span>
                  <b>Recording consent</b>
                  <small>Off by default. Required separately for applicable mentor sessions.</small>
                </span>
                <input type="checkbox" />
              </div>
              <div className="danger-zone">
                <b>Export or delete account data</b>
                <p>Export requests and account deletion require identity confirmation.</p>
                <button type="button" onClick={() => setExported(true)}>
                  {exported ? '✓ Export queued to your email' : 'Request data export'}
                </button>
                <button type="button" onClick={() => setDeleteWarning(true)}>
                  Delete account
                </button>
                {deleteWarning && (
                  <p
                    style={{ color: 'var(--danger)', fontSize: 'var(--text-xs)', marginTop: '6px' }}
                  >
                    Demo protection: account deletion is disabled in this preview environment.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="profile-form">
              <label>
                Full name
                <input defaultValue="Aarav Kumar" />
              </label>
              <label>
                Email address
                <input defaultValue="aarav@example.com" />
              </label>
              <label>
                Current status
                <select>
                  <option>Final-year student</option>
                  <option>Working professional</option>
                </select>
              </label>
              <label>
                Target role
                <input defaultValue="Software Engineer" />
              </label>
              <label className="full">
                Short background
                <textarea defaultValue="Computer science student focused on backend development and reliable web applications." />
              </label>
            </div>
          )}
          <div className="save-row">
            <Button onClick={() => setSaved(true)}>Save changes</Button>
            {saved && (
              <span>
                <PIcon name="check" /> Changes saved
              </span>
            )}
          </div>
        </section>
      </div>
    </>
  )
}

export function Saved({
  go,
  questions,
  onOpenQuestion,
  onRemoveQuestion,
}: {
  go: Go
  questions: QuestionItem[]
  onOpenQuestion: (question: QuestionItem) => void
  onRemoveQuestion: (id: string) => void
}) {
  const [tab, setTab] = useState('Questions')
  const [removed, setRemoved] = useState<string[]>([])
  const data: Record<string, string[]> = {
    Questions: questions.map((question) => question.title),
    Lessons: ['Build a confident self-introduction', 'Use STAR without sounding scripted'],
    Answers: ['Project challenge — draft 2'],
    Tracks: ['Software Engineering', 'Communication & Structure'],
  }
  return (
    <>
      <Title
        eyebrow="SAVED ITEMS"
        title="Your preparation library"
        copy="Questions, lessons and drafts you chose to keep."
      />
      <div className="app-tabs">
        {Object.keys(data).map((x) => (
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
      <section className="saved-list">
        {(tab === 'Questions' ? data[tab] : data[tab].filter((x) => !removed.includes(x))).map(
          (x, i) => (
            <div key={x}>
              <span className="saved-icon">{String(i + 1).padStart(2, '0')}</span>
              <span>
                <b>{x}</b>
                <small>{tab.slice(0, -1)} · Saved recently</small>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (tab === 'Questions') {
                    const question = questions[i]
                    if (question) onOpenQuestion(question)
                    return
                  }
                  go(tab === 'Lessons' ? 'lesson' : 'academy')
                }}
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => {
                  if (tab === 'Questions') {
                    const question = questions[i]
                    if (question) onRemoveQuestion(question.id)
                    return
                  }
                  setRemoved([...removed, x])
                }}
              >
                Remove
              </button>
            </div>
          ),
        )}
        {(tab === 'Questions'
          ? questions.length === 0
          : data[tab].every((x) => removed.includes(x))) && (
          <div className="empty-state">
            <PIcon name="bookmark" />
            <h3>No saved {tab.toLowerCase()}</h3>
            <p>Items you save will appear here.</p>
          </div>
        )}
      </section>
      {removed.length > 0 && (
        <div className="undo-toast">
          Item removed{' '}
          <button type="button" onClick={() => setRemoved([])}>
            Undo
          </button>
        </div>
      )}
    </>
  )
}

export function Sessions() {
  return <CandidateSessionsManager />
}

export function SessionDetail() {
  const [cancel, setCancel] = useState(false)
  const [review, setReview] = useState(false)
  const [rescheduled, setRescheduled] = useState(false)

  return (
    <>
      <Title
        eyebrow="BOOKING / DEMO-IS-1842"
        title="Project Defence Mock Interview"
        copy="Confirmed · Sample booking"
      />
      <div className="booking-detail">
        <section>
          <div className="detail-mentor">
            <div className="mentor-avatar">RM</div>
            <div>
              <span>MENTOR PROFILE EXAMPLE</span>
              <h2>Riya Mehta</h2>
              <p>Software Engineering · Project Defence</p>
            </div>
          </div>
          <div className="detail-time">
            <span>
              <small>DATE</small>
              <b>Wednesday, 18 June</b>
            </span>
            <span>
              <small>TIME</small>
              <b>6:00 PM IST</b>
            </span>
            <span>
              <small>DURATION</small>
              <b>45 minutes</b>
            </span>
          </div>
          <h3>Status timeline</h3>
          <div className="status-line">
            {['Booked', 'Confirmed', 'Session', 'Feedback'].map((x, i) => (
              <span className={i < 2 ? 'done' : ''} key={x}>
                <i>{i < 2 ? '✓' : i + 1}</i>
                {x}
              </span>
            ))}
          </div>
          <h3>Your preparation brief</h3>
          <p className="detail-copy">
            Focus on explaining project architecture, personal contribution and technical
            trade-offs.
          </p>
        </section>
        <aside>
          <span>SESSION ACTIONS</span>
          <Button quiet onClick={() => setRescheduled(true)}>
            {rescheduled ? 'Reschedule requested ✓' : 'Reschedule'}
          </Button>
          <Button quiet onClick={() => setCancel(true)}>
            Cancel session
          </Button>
          <hr />
          <button type="button" onClick={() => setReview(!review)}>
            Recording & privacy preferences
          </button>
          {review && <p>Recording is off. Any change requires separate informed consent.</p>}
          <small>Join session becomes available near the configured start time.</small>
        </aside>
      </div>
      {cancel && (
        <div className="inline-warning">
          <b>Cancel this sample booking?</b>
          <p>
            Cancellation consequences depend on the configured platform policy. No payment or refund
            will occur in this demo.
          </p>
          <button type="button" onClick={() => setCancel(false)}>
            Keep session
          </button>
          <button type="button" onClick={() => setCancel(false)}>
            Confirm cancellation
          </button>
        </div>
      )}
    </>
  )
}

export function Notifications({ go }: { go?: Go }) {
  const { user } = useAuth()
  const [read, setRead] = useState<number[]>([])
  const [items, setItems] = useState<string[][]>([
    [
      'Your mock report is ready',
      'Project explanation mock · practice score is ready to review',
      'Today',
    ],
    ['Mentor session confirmed', 'Open My Sessions to manage the booking', 'Today'],
    ['Continue your preparation plan', 'Your next activity is a guided practice.', 'Yesterday'],
  ])

  useEffect(() => {
    loadNotifications(user?.id || 'usr-cand-1').then((notes: AppNotification[]) => {
      if (notes.length === 0) return
      setItems(
        notes.map((note) => [
          note.title,
          note.message,
          note.createdAt ? new Date(note.createdAt).toLocaleString('en-IN') : 'Recent',
        ]),
      )
      setRead(notes.map((note, index) => (note.isRead ? index : -1)).filter((index) => index >= 0))
    })
  }, [user?.id])
  return (
    <>
      <Title
        eyebrow="NOTIFICATIONS"
        title="Stay on track"
        copy="Only useful preparation and session updates."
        action={
          <Button quiet onClick={() => setRead(items.map((_, i) => i))}>
            Mark all as read
          </Button>
        }
      />
      <div className="notification-layout">
        <section>
          {items.map((x, i) => (
            <button
              type="button"
              className={read.includes(i) ? 'read' : ''}
              onClick={() => setRead([...read, i])}
              key={x[0]}
            >
              <span>
                <PIcon name={i === 1 ? 'user' : i === 3 ? 'book' : 'bell'} />
                {!read.includes(i) && <i />}
              </span>
              <div>
                <b>{x[0]}</b>
                <p>{x[1]}</p>
                <small>{x[2]}</small>
              </div>
              <PIcon />
            </button>
          ))}
        </section>
        <aside>
          <span>NOTIFICATION PREFERENCES</span>
          <p>Choose which reminders you receive. Marketing remains off unless you opt in.</p>
          <button type="button" onClick={() => go?.('settings')}>
            Manage preferences <PIcon />
          </button>
        </aside>
      </div>
    </>
  )
}

export function Billing() {
  const [modal, setModal] = useState(false)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  return (
    <>
      <Title
        eyebrow="BILLING & PLAN"
        title="Your plan"
        copy="Prototype plan and usage data — no real transactions."
      />
      <section className="plan-card">
        <div>
          <span>CURRENT DEMO PLAN</span>
          <h2>Practice Plus</h2>
          <p>AI practice, full reports and learning academy access.</p>
        </div>
        <div>
          <b>₹499</b>
          <span>/ month · demo</span>
          <Button onClick={() => setModal(true)}>Manage plan</Button>
        </div>
      </section>
      <div className="usage-grid">
        {[
          ['AI mock minutes', '165 of 300 min', 55],
          ['Detailed reports', '8 of 15 reports', 53],
          ['Saved answers', '6 of 25 drafts', 24],
        ].map((x) => (
          <section key={x[0]}>
            <span>{x[0]}</span>
            <b>{x[1]}</b>
            <i>
              <em style={{ width: `${x[2]}%` }} />
            </i>
          </section>
        ))}
      </div>
      <section className="invoice-table">
        <div>
          <h2>Payment history</h2>
          <span>DEMO DATA</span>
        </div>
        <header>
          <span>Date</span>
          <span>Description</span>
          <span>Amount</span>
          <span>Status</span>
          <span />
        </header>
        {[
          ['01 Jun 2025', 'Practice Plus — sample', '₹499', 'Demo paid'],
          ['01 May 2025', 'Practice Plus — sample', '₹499', 'Demo paid'],
        ].map((x) => (
          <div key={x[0]}>
            {x.map((v) => (
              <span key={v}>{v}</span>
            ))}
            <button type="button" onClick={() => setDownloaded(x[0])}>
              {downloaded === x[0] ? '✓ Downloaded' : 'Invoice'}
            </button>
          </div>
        ))}
      </section>
      {modal && (
        <div className="inline-warning">
          <b>Manage demo subscription</b>
          <p>Plan changes are simulated and will not create a charge.</p>
          <button type="button" onClick={() => setModal(false)}>
            Keep current plan
          </button>
          <button type="button" onClick={() => setModal(false)}>
            Switch demo plan
          </button>
        </div>
      )}
    </>
  )
}

export function Settings() {
  const { data, update } = usePrototypeState()
  const tabs = [
    'Account',
    'Appearance',
    'Notifications',
    'Language & Accessibility',
    'Privacy',
    'Recording & Transcript',
    'Security',
    'Data & Account',
  ]
  const [tab, setTab] = useState('Account')
  const [saved, setSaved] = useState(false)
  return (
    <>
      <Title
        eyebrow="SETTINGS"
        title="Account and privacy"
        copy="Control notifications, accessibility, consent and your data."
      />
      <div className="settings-layout">
        <aside>
          {tabs.map((x) => (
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
            <NotificationPreferencesCard userId="usr-cand-1" />
          ) : tab === 'Account' ? (
            <div className="profile-form">
              <label>
                Full name
                <input defaultValue="Aarav Kumar" />
              </label>
              <label>
                Email
                <input defaultValue="aarav@example.com" />
              </label>
              <label className="full">
                Interface language
                <select>
                  <option>English</option>
                  <option>Hindi</option>
                </select>
              </label>
            </div>
          ) : tab === 'Data & Account' ? (
            <div className="danger-zone">
              <b>Export your data</b>
              <p>Request a copy of profile, practice and saved content data.</p>
              <button type="button" onClick={() => setSaved(true)}>
                Request export
              </button>
              <hr />
              <b>Delete account</b>
              <p>
                This is irreversible after identity confirmation and the configured waiting period.
              </p>
              <input placeholder='Type "DELETE" to continue' />
              <button type="button">Delete account</button>
            </div>
          ) : (
            <div className="setting-toggles">
              {(tab === 'Notifications'
                ? [
                    'Booking reminders',
                    'Learning plan reminders',
                    'Product updates',
                    'Marketing messages',
                  ]
                : tab === 'Privacy'
                  ? [
                      'Personalised recommendations',
                      'Share anonymous product analytics',
                      'Mentor preparation brief sharing',
                    ]
                  : tab === 'Recording & Transcript'
                    ? [
                        'Save AI text transcripts',
                        'Allow mentor session recording',
                        'Auto-delete transcripts after 90 days',
                      ]
                    : tab === 'Security'
                      ? ['Email alerts for new sign-ins', 'Sign out other demo sessions']
                      : [
                          'Reduced motion',
                          'Captions and transcripts',
                          'Higher contrast',
                          'Larger interface text',
                        ]
              ).map((x) => (
                <label key={x}>
                  <span>
                    <b>{x}</b>
                    <small>
                      {x.includes('Marketing')
                        ? 'Off by default'
                        : x.includes('recording')
                          ? 'Requires separate consent for every session'
                          : 'You can change this any time.'}
                    </small>
                  </span>
                  <input
                    type="checkbox"
                    checked={
                      x === 'Reduced motion'
                        ? data.reducedMotion
                        : x === 'Captions and transcripts'
                          ? data.captions
                          : undefined
                    }
                    defaultChecked={
                      x !== 'Reduced motion' &&
                      x !== 'Captions and transcripts' &&
                      !x.includes('Marketing') &&
                      !x.includes('recording')
                        ? true
                        : undefined
                    }
                    onChange={(e) =>
                      x === 'Reduced motion'
                        ? update(
                            { reducedMotion: e.target.checked },
                            'Candidate updated reduced-motion preference',
                          )
                        : x === 'Captions and transcripts'
                          ? update(
                              { captions: e.target.checked },
                              'Candidate updated transcript preference',
                            )
                          : undefined
                    }
                  />
                </label>
              ))}
            </div>
          )}
          <div className="save-row">
            <Button
              onClick={() => {
                setSaved(true)
                update({}, 'Candidate saved settings')
              }}
            >
              Save preferences
            </Button>
            {saved && (
              <span>
                <PIcon name="check" /> Settings saved and applied
              </span>
            )}
          </div>
        </section>
      </div>
    </>
  )
}

export function Phase3Page({
  page,
  go,
  questions,
  savedQuestionIds,
  savingQuestionId,
  selectedQuestion,
  onToggleSavedQuestion,
  onOpenQuestion,
}: {
  page: string
  go: Go
  questions: QuestionItem[]
  savedQuestionIds: string[]
  savingQuestionId: string | null
  selectedQuestion: QuestionItem | null
  onToggleSavedQuestion: (id: string) => void
  onOpenQuestion: (question: QuestionItem) => void
}) {
  if (page === 'academy') return <Academy go={go} />
  if (page === 'lesson') return <Lesson go={go} />
  if (page === 'answerLab') return <AnswerLab />
  if (page === 'questions')
    return (
      <QuestionBank
        go={go}
        questions={questions}
        savedQuestionIds={savedQuestionIds}
        savingQuestionId={savingQuestionId}
        onToggleSavedQuestion={onToggleSavedQuestion}
        onOpenQuestion={onOpenQuestion}
      />
    )
  if (page === 'question')
    return (
      <QuestionDetail
        go={go}
        question={selectedQuestion}
        saved={selectedQuestion ? savedQuestionIds.includes(selectedQuestion.id) : false}
        saving={selectedQuestion ? savingQuestionId === selectedQuestion.id : false}
        onToggleSaved={() => {
          if (selectedQuestion) onToggleSavedQuestion(selectedQuestion.id)
        }}
      />
    )
  if (page === 'profile') return <CandidateProfileEditor />
  if (page === 'saved')
    return (
      <Saved
        go={go}
        questions={questions.filter((question) => savedQuestionIds.includes(question.id))}
        onOpenQuestion={onOpenQuestion}
        onRemoveQuestion={onToggleSavedQuestion}
      />
    )
  if (page === 'sessions') return <Sessions />
  if (page === 'sessionDetail') return <SessionDetail />
  if (page === 'notifications') return <Notifications go={go} />
  if (page === 'billing') return <Billing />
  return <Settings />
}
