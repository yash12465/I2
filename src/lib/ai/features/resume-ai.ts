import { aiRouter } from "../ai-router"
import { AIPrompts } from "../ai-prompts"
import { AIValidation } from "../ai-validation"

export interface ResumeAnalysisResult {
  summary: string
  technicalSkills: string[]
  nonTechnicalSkills: string[]
  education: Array<{ institution: string; degree: string; year: string }>
  experience: Array<{ role: string; company: string; duration: string; highlights: string[] }>
  projects: Array<{ title: string; technologies: string[]; description: string }>
  certifications: string[]
  strengths: string[]
  missingSkills: string[]
  improvementSuggestions: string[]
  recommendedRoles: string[]
  resumeInterviewQuestions: Array<{
    question: string
    topic: string
    intent: string
  }>
}

// In-memory store for resume analyses
const analysesByUserId = new Map<string, ResumeAnalysisResult[]>()

export const ResumeAI = {
  analyzeResume: async (params: {
    userId: string
    resumeText: string
    resumeFilePath?: string
  }): Promise<ResumeAnalysisResult> => {
    if (!params.resumeText || params.resumeText.trim().length < 50) {
      throw new Error("Resume content is too short for meaningful analysis. Please provide full resume text.")
    }

    const fallback: ResumeAnalysisResult = {
      summary: "Candidate with foundational technical experience.",
      technicalSkills: ["JavaScript", "React", "Node.js", "SQL"],
      nonTechnicalSkills: ["Communication", "Problem Solving"],
      education: [],
      experience: [],
      projects: [],
      certifications: [],
      strengths: ["Clear project articulation", "Solid foundational skills"],
      missingSkills: ["System Design Trade-offs", "Production Monitoring"],
      improvementSuggestions: ["Quantify impact in project descriptions", "Highlight individual ownership"],
      recommendedRoles: ["Software Engineer", "Full Stack Developer"],
      resumeInterviewQuestions: [
        {
          question: "Can you explain the architecture and key challenges of your flagship project?",
          topic: "Project Architecture",
          intent: "Assess depth of technical ownership",
        },
      ],
    }

    const response = await aiRouter.execute(
      {
        userId: params.userId,
        systemPrompt: AIPrompts.resumeAnalysis,
        messages: [
          {
            role: "user",
            content: `Candidate Resume Content:\n\n${params.resumeText.slice(0, 8000)}`,
          },
        ],
        responseFormat: "json",
      },
      "resume_analysis"
    )

    const result = AIValidation.extractJson<ResumeAnalysisResult>(response.content, fallback)

    const list = analysesByUserId.get(params.userId) || []
    list.push(result)
    analysesByUserId.set(params.userId, list)

    return result
  },

  getLatestAnalysis: async (userId: string): Promise<ResumeAnalysisResult | null> => {
    const list = analysesByUserId.get(userId)
    if (!list || list.length === 0) return null
    return list[list.length - 1]
  },
}
