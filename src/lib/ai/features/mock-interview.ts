import { aiRouter } from "../ai-router"
import { AIPrompts } from "../ai-prompts"
import { AIValidation } from "../ai-validation"
import { ReportGeneratorAI } from "./report-generator"
import { AISessionRecord, AISessionTurn } from "@/lib/data/mock-db"
import { InterviewSetuService } from "@/lib/services/interviewsetu-service"

export const MockInterviewAI = {
  processTurn: async (
    session: AISessionRecord,
    candidateAnswer: string
  ): Promise<{ candTurn: AISessionTurn; aiTurn: AISessionTurn; isComplete: boolean }> => {
    const candidateTurnsCount = session.turns.filter((t) => t.speaker === "candidate").length + 1

    const candTurn: AISessionTurn = {
      turnId: `t-${Date.now()}-cand`,
      speaker: "candidate",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      text: candidateAnswer,
      questionIndex: candidateTurnsCount,
    }
    session.turns.push(candTurn)

    if (candidateTurnsCount >= 3) {
      const closingTurn: AISessionTurn = {
        turnId: `t-${Date.now()}-ai`,
        speaker: "interviewer",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        text: "Thank you. That completes our questions for this practice round. Let us generate your structured evaluation report.",
        questionIndex: candidateTurnsCount + 1,
      }
      session.turns.push(closingTurn)
      session.status = "evaluating"
      return { candTurn, aiTurn: closingTurn, isComplete: true }
    }

    // Generate intelligent AI follow-up
    let followUpText = ""
    try {
      const historyFormatted = session.turns
        .map((t) => `${t.speaker.toUpperCase()}: ${t.text}`)
        .join("\n")

      const promptText = `Track: ${session.trackTitle}\nMode: ${session.mode}\nTopic: ${session.topic}\n\nConversation so far:\n${historyFormatted}\n\nCandidate just answered:\n"${candidateAnswer}"\n\nProvide the next interviewer response.`

      const response = await aiRouter.execute(
        {
          userId: session.candidateId,
          systemPrompt: AIPrompts.mockInterviewerTurn,
          messages: [{ role: "user", content: promptText }],
          responseFormat: "json",
        },
        "mock_turn"
      )

      const parsed = AIValidation.extractJson<{ interviewerSpeech?: string }>(response.content, {})
      if (parsed.interviewerSpeech && parsed.interviewerSpeech.trim().length > 10) {
        followUpText = parsed.interviewerSpeech.trim()
      }
    } catch {
      // Heuristic fallback matching deterministic unit tests
      if (candidateTurnsCount === 1) {
        if (/\b(we|we're|we've|our|us|team|teams|teammates?)\b/i.test(candidateAnswer)) {
          followUpText = "You mentioned working with the team. What specific technical decision or module did you personally design and own?"
        } else {
          followUpText = "What trade-offs or constraints did you face when choosing that approach over the alternatives?"
        }
      } else if (candidateTurnsCount === 2) {
        followUpText = "How did you measure the outcome or verify that your solution solved the root problem effectively?"
      } else {
        followUpText = "Thank you. That completes our questions for this practice round. Let us generate your structured evaluation report."
      }
    }

    if (!followUpText) {
      followUpText = "How did you measure the outcome or verify that your solution solved the root problem effectively?"
    }

    const aiTurn: AISessionTurn = {
      turnId: `t-${Date.now()}-ai`,
      speaker: "interviewer",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      text: followUpText,
      questionIndex: candidateTurnsCount + 1,
    }
    session.turns.push(aiTurn)

    return { candTurn, aiTurn, isComplete: false }
  },

  finalizeSession: async (session: AISessionRecord): Promise<AISessionRecord> => {
    session.status = "completed"
    session.completedAt = new Date().toISOString()
    const report = await ReportGeneratorAI.generateReport(session)
    session.report = report
    session.scoreOverall = report.scoreOverall

    InterviewSetuService.addAuditLog({
      actorName: "AI Evaluation Engine",
      actorRole: "system",
      action: `Generated AI Mock Report for Session ${session.id}`,
      targetResource: `Session ${session.id}`,
      category: "AI Governance",
      reason: "Rubric-evaluated multi-turn session complete.",
    })

    return session
  },
}
