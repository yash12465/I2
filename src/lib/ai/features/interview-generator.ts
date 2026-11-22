import { aiRouter } from "../ai-router"
import { AIPrompts } from "../ai-prompts"
import { AIValidation } from "../ai-validation"

export interface GeneratedQuestionItem {
  id: string
  question: string
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  topic: string
  expectedPoints: string[]
  evaluationRubric: string
  suggestedFollowUps: string[]
}

export interface GeneratedQuestionSet {
  id: string
  trackSlug: string
  roleTitle: string
  interviewType: string
  difficulty: string
  questions: GeneratedQuestionItem[]
  timesUsed: number
}

// In-memory cache for generated question sets
const cachedSets = new Map<string, GeneratedQuestionSet>()

export const InterviewGeneratorAI = {
  generateInterviewSet: async (params: {
    userId: string
    trackSlug: string
    roleTitle: string
    interviewType: string
    difficulty: "Beginner" | "Intermediate" | "Advanced"
    numberOfQuestions?: number
    focusTopics?: string[]
  }): Promise<GeneratedQuestionSet> => {
    const count = Math.min(params.numberOfQuestions || 5, 8)
    const cacheKey = `${params.trackSlug}:${params.interviewType}:${params.difficulty}`

    // 1. Check existing cached sets
    const existing = cachedSets.get(cacheKey)
    if (existing) {
      existing.timesUsed += 1
      return { ...existing }
    }

    const fallback: { questions: GeneratedQuestionItem[] } = {
      questions: [
        {
          id: "q-1",
          question: `Can you walk me through an important technical project you built, explaining your architecture choices?`,
          difficulty: params.difficulty,
          topic: "Architecture & Implementation",
          expectedPoints: [
            "Clear technical motivation and project objective",
            "Reasoning behind component decomposition and technology stack",
            "Individual contributions and challenges overcome",
          ],
          evaluationRubric: "Demonstrates clear personal ownership, modular design, and technical depth.",
          suggestedFollowUps: ["What trade-offs led you to choose this database/framework over alternatives?"],
        },
        {
          id: "q-2",
          question: "How do you handle concurrency, bottlenecks, or failure modes in backend services?",
          difficulty: params.difficulty,
          topic: "Reliability & Scalability",
          expectedPoints: [
            "Understanding of connection pooling, caching, or rate limiting",
            "Graceful degradation and timeout handling",
          ],
          evaluationRubric: "Articulates failure scenarios and practical mitigation strategies.",
          suggestedFollowUps: ["How did you monitor or verify that performance remained stable?"],
        },
      ],
    }

    const userPrompt = `Generate ${count} high-yield interview questions for:
Role: ${params.roleTitle}
Track: ${params.trackSlug}
Type: ${params.interviewType}
Difficulty: ${params.difficulty}
Focus Topics: ${(params.focusTopics || []).join(", ") || "Core competencies"}
`

    const response = await aiRouter.execute(
      {
        userId: params.userId,
        systemPrompt: AIPrompts.interviewGenerator,
        messages: [{ role: "user", content: userPrompt }],
        responseFormat: "json",
      },
      "interview_generation"
    )

    const parsed = AIValidation.extractJson<{ questions: GeneratedQuestionItem[] }>(response.content, fallback)
    const setId = "qs-" + Date.now() + "-" + Math.floor(1000 + Math.random() * 9000)

    const newSet: GeneratedQuestionSet = {
      id: setId,
      trackSlug: params.trackSlug,
      roleTitle: params.roleTitle,
      interviewType: params.interviewType,
      difficulty: params.difficulty,
      questions: parsed.questions,
      timesUsed: 1,
    }

    cachedSets.set(cacheKey, newSet)
    return newSet
  },
}
