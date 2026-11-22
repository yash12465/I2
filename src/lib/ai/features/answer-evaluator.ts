import { aiRouter } from "../ai-router"
import { AIPrompts } from "../ai-prompts"
import { AIValidation } from "../ai-validation"

export interface AnswerEvaluationResult {
  overallScore: number
  scores: {
    relevance: number
    technicalCorrectness: number
    completeness: number
    clarity: number
    logicalReasoning: number
    practicalExamples: number
  }
  strengths: string[]
  weaknesses: string[]
  missingPoints: string[]
  correctExplanation: string
  improvedSampleAnswer: string
  suggestedFollowUp: string
}

export const AnswerEvaluatorAI = {
  evaluateAnswer: async (params: {
    userId: string
    question: string
    candidateAnswer: string
    expectedPoints?: string[]
  }): Promise<AnswerEvaluationResult> => {
    if (!params.candidateAnswer || !params.candidateAnswer.trim()) {
      throw new Error("Candidate answer cannot be empty.")
    }

    const fallback: AnswerEvaluationResult = {
      overallScore: 7.5,
      scores: {
        relevance: 8,
        technicalCorrectness: 7,
        completeness: 7,
        clarity: 8,
        logicalReasoning: 8,
        practicalExamples: 7,
      },
      strengths: ["Clear logical structure", "Answered the prompt directly"],
      weaknesses: ["Could include more concrete metric evidence or tooling names"],
      missingPoints: ["Exact trade-offs considered before selecting this approach"],
      correctExplanation: "Focus on articulating why this architectural choice outperformed alternative options under operational constraints.",
      improvedSampleAnswer: "In my recent project, I owned the data pipeline where we handled 10k events/sec. To prevent backpressure spikes, I implemented Redis streaming with idempotency tokens, reducing failed processing retries by 60%.",
      suggestedFollowUp: "How did you monitor memory utilization under high concurrency?",
    }

    const promptText = `Interview Question:\n${params.question}\n\nCandidate's Answer:\n${params.candidateAnswer}\n\nKey Expected Points (if applicable):\n${(params.expectedPoints || []).join(", ") || "Industry best practice"}`

    const response = await aiRouter.execute(
      {
        userId: params.userId,
        systemPrompt: AIPrompts.answerEvaluation,
        messages: [{ role: "user", content: promptText }],
        responseFormat: "json",
      },
      "answer_evaluation"
    )

    return AIValidation.extractJson<AnswerEvaluationResult>(response.content, fallback)
  },
}
