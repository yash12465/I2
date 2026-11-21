'use client'

import React, { useState } from 'react'
import { Sparkles, X, CheckCircle2, AlertCircle, Calendar, ArrowRight, Brain, Zap } from 'lucide-react'

interface JDAnalysisResult {
  roleTitle: string
  companyName?: string
  matchPercentage: number
  extractedSkills: string[]
  missingSkills: string[]
  suggestedQuestions: Array<{
    id?: string
    text: string
    type?: string
    difficulty?: string
  }>
  preparationPlan?: {
    summary?: string
    focusAreas?: string[]
    recommendedDays?: number
    milestones?: Array<{ day: number; topic: string; tasks: string[] }>
  }
}

interface JobDescriptionModalProps {
  isOpen: boolean
  onClose: () => void
  candidateSkills?: string[]
  onStartCustomInterview?: (roleTitle: string, questions: string[]) => void
}

export function JobDescriptionModal({
  isOpen,
  onClose,
  candidateSkills = ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'System Design'],
  onStartCustomInterview,
}: JobDescriptionModalProps) {
  const [roleTitle, setRoleTitle] = useState('Full Stack Software Engineer')
  const [companyName, setCompanyName] = useState('')
  const [jdText, setJdText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<JDAnalysisResult | null>(null)

  if (!isOpen) return null

  const handleAnalyze = async () => {
    if (!jdText.trim()) {
      setError('Please paste the job description text.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/v1/ai/jd/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleTitle: roleTitle.trim() || 'Software Engineer',
          companyName: companyName.trim() || undefined,
          jdText: jdText.trim(),
          candidateSkills,
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to analyze job description.')
      }

      setAnalysis(json.data)
    } catch (err: any) {
      console.error('JD analysis error:', err)
      setError(err.message || 'Error communicating with AI service.')
    } finally {
      setLoading(false)
    }
  }

  const sampleJd = `We are looking for a Senior Full Stack Engineer proficient in TypeScript, React, Next.js, and Node.js.
Requirements:
- 3+ years experience building web applications with React and Node.js.
- Strong understanding of relational databases (PostgreSQL) and schema design.
- Hands-on experience with Docker, CI/CD, and AWS or GCP cloud services.
- Knowledge of Redis caching, distributed systems, and microservices architecture.
- Excellent communication skills and ability to lead technical project discussions.`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-surface rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border bg-surface-soft">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-brand" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-ink">AI Job Description Matcher</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-success-soft text-success border border-success-border">
                  Zero-Cost AI
                </span>
              </div>
              <p className="text-xs text-muted">
                Match your profile skills against target job postings & generate tailored interview prep.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface border border-transparent hover:border-border transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          {error && (
            <div className="p-4 rounded-2xl bg-danger-soft border border-danger-border flex items-start gap-3 text-xs text-danger">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!analysis ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Target Role Title</label>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g. Full Stack Engineer"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-ink text-xs focus:outline-hidden focus:ring-2 focus:ring-brand/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Company Name (Optional)</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Google, Stripe, or Startup"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-ink text-xs focus:outline-hidden focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-ink">Job Description Text</label>
                  <button
                    type="button"
                    onClick={() => setJdText(sampleJd)}
                    className="text-[11px] text-brand hover:underline font-medium"
                  >
                    Paste sample JD
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste the full job description or requirements here..."
                  className="w-full p-3.5 rounded-2xl border border-border bg-surface text-ink text-xs leading-relaxed focus:outline-hidden focus:ring-2 focus:ring-brand/30 resize-none"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-surface-soft border border-border/80 flex items-center justify-between text-xs">
                <span className="text-muted">
                  Matching against your <b>{candidateSkills.length}</b> verified profile skills
                </span>
                <span className="font-semibold text-ink">
                  {candidateSkills.slice(0, 3).join(', ')}
                  {candidateSkills.length > 3 ? ` +${candidateSkills.length - 3} more` : ''}
                </span>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyze}
                className="w-full py-3 px-4 rounded-2xl bg-brand hover:bg-brand-hover disabled:opacity-50 text-inverse font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
              >
                {loading ? (
                  <>
                    <Zap className="w-4 h-4 animate-spin text-inverse" />
                    Analyzing with Zero-Cost AI...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4" />
                    Analyze Match & Generate Prep Plan
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Score Banner */}
              <div className="p-5 rounded-3xl bg-surface-soft border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center font-bold text-xl ${
                      analysis.matchPercentage >= 75
                        ? 'bg-success-soft text-success border border-success-border'
                        : analysis.matchPercentage >= 50
                          ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30'
                          : 'bg-brand-soft text-brand border border-brand-border'
                    }`}
                  >
                    <span>{analysis.matchPercentage}%</span>
                    <span className="text-[9px] uppercase font-semibold">Match</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-ink text-base">{analysis.roleTitle}</h3>
                    <p className="text-xs text-muted">
                      {analysis.companyName ? `${analysis.companyName} · ` : ''}
                      {analysis.matchPercentage >= 75
                        ? 'Strong candidate alignment with high probability of shortlisting'
                        : analysis.matchPercentage >= 50
                          ? 'Moderate match. Focus on missing skills to strengthen profile'
                          : 'Stretch opportunity. Focus on key prerequisite gaps'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAnalysis(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-semibold text-muted hover:text-ink hover:bg-surface"
                >
                  Analyze Another
                </button>
              </div>

              {/* Skills Analysis Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-surface border border-border">
                  <h4 className="text-xs font-bold text-ink flex items-center gap-2 mb-2.5">
                    <CheckCircle2 className="w-4 h-4 text-success" />
                    Key Required Skills ({analysis.extractedSkills.length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.extractedSkills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-lg bg-surface-soft border border-border text-[11px] font-medium text-ink"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-surface border border-border">
                  <h4 className="text-xs font-bold text-ink flex items-center gap-2 mb-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                    Identified Skill Gaps ({analysis.missingSkills.length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.missingSkills.length > 0 ? (
                      analysis.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[11px] font-medium"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-success">
                        No critical skill gaps found! Your profile covers the core requirements.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Tailored Interview Questions */}
              {analysis.suggestedQuestions && analysis.suggestedQuestions.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
                      Tailored Questions for This JD
                    </h4>
                    <span className="text-[11px] text-muted">
                      {analysis.suggestedQuestions.length} AI-predicted questions
                    </span>
                  </div>
                  <div className="space-y-2">
                    {analysis.suggestedQuestions.map((q, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-surface-soft border border-border/80 flex items-start gap-3"
                      >
                        <span className="w-5 h-5 rounded-full bg-brand/10 text-brand text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="flex-1">
                          <p className="text-xs text-ink font-medium leading-relaxed">{q.text}</p>
                          {(q.type || q.difficulty) && (
                            <div className="flex items-center gap-2 mt-1.5">
                              {q.type && (
                                <span className="text-[10px] text-muted px-1.5 py-0.5 rounded bg-surface border border-border">
                                  {q.type}
                                </span>
                              )}
                              {q.difficulty && (
                                <span className="text-[10px] text-muted px-1.5 py-0.5 rounded bg-surface border border-border">
                                  {q.difficulty}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Preparation Milestones */}
              {analysis.preparationPlan?.milestones && analysis.preparationPlan.milestones.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-brand" />
                    Personalized Preparation Roadmap
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {analysis.preparationPlan.milestones.map((m) => (
                      <div
                        key={m.day}
                        className="p-3 rounded-xl bg-surface border border-border/90 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-brand text-[11px]">Day {m.day}</span>
                          <span className="text-ink font-semibold">{m.topic}</span>
                        </div>
                        <ul className="text-[11px] text-muted list-disc list-inside space-y-0.5">
                          {m.tasks.map((t, tidx) => (
                            <li key={tidx}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-border">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-muted hover:text-ink hover:bg-surface-soft"
                >
                  Close
                </button>
                {onStartCustomInterview && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onStartCustomInterview(
                        analysis.roleTitle,
                        analysis.suggestedQuestions.map((q) => q.text)
                      )
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-inverse text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
                  >
                    <span>Practice Questions Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
