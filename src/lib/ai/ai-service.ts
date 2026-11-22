import { ResumeAI } from "./features/resume-ai"
import { JobDescriptionAI } from "./features/job-description-ai"
import { InterviewGeneratorAI } from "./features/interview-generator"
import { MockInterviewAI } from "./features/mock-interview"
import { AnswerEvaluatorAI } from "./features/answer-evaluator"
import { AIUsageManager } from "./ai-usage-manager"
import { aiRouter } from "./ai-router"

export const AIService = {
  // Feature delegates
  analyzeResume: ResumeAI.analyzeResume,
  getLatestResumeAnalysis: ResumeAI.getLatestAnalysis,
  analyzeJobDescription: JobDescriptionAI.analyzeJobDescription,
  generateInterviewSet: InterviewGeneratorAI.generateInterviewSet,
  processMockTurn: MockInterviewAI.processTurn,
  finalizeMockSession: MockInterviewAI.finalizeSession,
  evaluateAnswer: AnswerEvaluatorAI.evaluateAnswer,

  // Diagnostics and Quota tracking
  getDiagnostics: () => aiRouter.getDiagnostics(),
  getStudentUsage: AIUsageManager.getStudentUsageToday,
}
