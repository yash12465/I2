import { aiRouter } from "../ai-router"
import { AIPrompts } from "../ai-prompts"
import { AIValidation } from "../ai-validation"

export interface JdAnalysisResult {
  roleTitle: string
  companyOverview: string
  requiredSkills: string[]
  preferredSkills: string[]
  keyResponsibilities: string[]
  matchPercentage: number
  matchedSkills: string[]
  missingSkills: string[]
  preparationRecommendations: string[]
  roleSpecificQuestions: Array<{
    question: string
    type: string
    expectedFocus: string
  }>
}

// In-memory store for JD analyses
const jdAnalysesByUserId = new Map<string, JdAnalysisResult[]>()

export const JobDescriptionAI = {
  analyzeJobDescription: async (params: {
    userId: string
    jdText: string
    roleTitle?: string
    companyName?: string
    candidateProfileText?: string
  }): Promise<JdAnalysisResult> => {
    if (!params.jdText || params.jdText.trim().length < 50) {
      throw new Error("Job description is too short. Please paste a complete job description.")
    }

    const fallback: JdAnalysisResult = {
      roleTitle: params.roleTitle || "Software Engineer",
      companyOverview: "Technology company seeking engineer with strong core fundamentals.",
      requiredSkills: ["Data Structures", "System Design", "Backend Development"],
      preferredSkills: ["Cloud Infrastructure", "Kubernetes", "Microservices"],
      keyResponsibilities: ["Design and maintain scalable APIs", "Collaborate on architecture decisions"],
      matchPercentage: 75,
      matchedSkills: ["Data Structures", "Backend Development"],
      missingSkills: ["Large-scale Distributed Systems"],
      preparationRecommendations: [
        "Review database indexing and query optimization",
        "Practice high-level system design trade-offs",
      ],
      roleSpecificQuestions: [
        {
          question: "How would you design a rate limiter to protect backend APIs from abusive traffic?",
          type: "System Design",
          expectedFocus: "Token bucket or leaky bucket algorithm and Redis state storage",
        },
      ],
    }

    const promptContent = `Target Job Description:\n${params.jdText.slice(0, 6000)}\n\nCandidate Skills & Background:\n${(params.candidateProfileText || "Student candidate with background in software development and Computer Science fundamentals.").slice(0, 3000)}`

    const response = await aiRouter.execute(
      {
        userId: params.userId,
        systemPrompt: AIPrompts.jobDescriptionAnalysis,
        messages: [{ role: "user", content: promptContent }],
        responseFormat: "json",
      },
      "jd_analysis"
    )

    const result = AIValidation.extractJson<JdAnalysisResult>(response.content, fallback)

    const userAnalyses = jdAnalysesByUserId.get(params.userId) || []
    userAnalyses.push(result)
    jdAnalysesByUserId.set(params.userId, userAnalyses)

    return result
  },

  getLatestAnalysis: async (userId: string): Promise<JdAnalysisResult | null> => {
    const list = jdAnalysesByUserId.get(userId)
    if (!list || list.length === 0) return null
    return list[list.length - 1]
  },
}
