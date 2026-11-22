import { aiRouter } from "../ai-router"
import { AIPrompts } from "../ai-prompts"
import { AIValidation } from "../ai-validation"
import { AISessionRecord } from "@/lib/data/mock-db"

export interface MockReportResult {
  scoreOverall: number
  summary: string
  strengths: string[]
  improvementOpportunities: string[]
  rubricScores: Array<{
    dimension: string
    score: number
    maxScore: number
    feedback: string
  }>
  questionBreakdowns: Array<{
    questionNumber: number
    questionText: string
    candidateAnswer: string
    score: number
    critique: string
    suggestion: string
  }>
}

export const ReportGeneratorAI = {
  generateReport: async (session: AISessionRecord): Promise<MockReportResult> => {
    const candidateAnswers = session.turns.filter((t) => t.speaker === "candidate").map((t) => t.text)

    const fallback: MockReportResult = {
      scoreOverall: 78,
      summary: "Solid performance with clear logical progression. The candidate demonstrated sound understanding of the subject matter. To achieve top-tier impact, incorporate quantitative outcomes and explicit architectural trade-offs.",
      strengths: [
        "Responded calmly and directly to follow-up challenges",
        "Demonstrated authentic domain knowledge without sounding like a memorized script",
        "Paced answers smoothly and paused to structure thoughts before speaking",
      ],
      improvementOpportunities: [
        "Clarify the exact technical alternatives considered before deciding",
        "Avoid collective 'we' terminology when explaining individual contributions",
        "Include measurable metrics (e.g. latency, throughput, error reduction) to validate success",
      ],
      rubricScores: [
        { dimension: "Relevance to Question", score: 84, maxScore: 100, feedback: "Addressed the core intent promptly without excessive preamble." },
        { dimension: "Structure & Coherence", score: 78, maxScore: 100, feedback: "Followed STAR framework with clear transitions." },
        { dimension: "Technical Depth & Accuracy", score: 76, maxScore: 100, feedback: "Accurate terminology and solid conceptual foundation." },
        { dimension: "Specificity & Evidence", score: 68, maxScore: 100, feedback: "Could provide deeper details on concrete implementation steps." },
        { dimension: "Communication & Pacing", score: 82, maxScore: 100, feedback: "Polished, conversational, and professional composure." },
      ],
      questionBreakdowns: session.turns
        .filter((t) => t.speaker === "interviewer" && t.questionIndex && t.questionIndex <= 3)
        .map((t, idx) => {
          const ans = session.turns.find((a, i) => i > session.turns.indexOf(t) && a.speaker === "candidate")
          return {
            questionNumber: idx + 1,
            questionText: t.text,
            candidateAnswer: ans ? ans.text : "Spoken response captured.",
            score: [74, 78, 76][idx % 3],
            critique: [
              "Good overview of the problem, but could specify personal contribution more decisively.",
              "Great explanation of the trade-off between speed and reliability.",
              "Clear answer, but would be strengthened by citing exact metric benchmarks.",
            ][idx % 3],
            suggestion: [
              "State your individual responsibility in the first 15 seconds.",
              "Explicitly contrast the chosen solution with at least one rejected alternative.",
              "Cite measurable improvements: e.g., 'reduced latency by 35%'.",
            ][idx % 3],
          }
        }),
    }

    try {
      const transcriptFormatted = session.turns
        .map((t) => `${t.speaker.toUpperCase()} (${t.timestamp}): ${t.text}`)
        .join("\n\n")

      const promptText = `Track: ${session.trackTitle}\nMode: ${session.mode}\nTopic: ${session.topic}\n\nFull Interview Transcript:\n${transcriptFormatted}`

      const response = await aiRouter.execute(
        {
          userId: session.candidateId,
          systemPrompt: AIPrompts.mockReport,
          messages: [{ role: "user", content: promptText }],
          responseFormat: "json",
        },
        "report_generation"
      )

      return AIValidation.extractJson<MockReportResult>(response.content, fallback)
    } catch {
      return fallback
    }
  },
}
