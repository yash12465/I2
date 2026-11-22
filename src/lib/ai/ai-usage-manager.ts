import { AI_CONFIG } from "./ai-config"

interface UsageLog {
  id: string
  userId: string
  provider: string
  model: string
  feature: string
  inputTokens: number
  outputTokens: number
  costUsd: number
  latencyMs: number
  createdAt: Date
}

// In-memory usage logs store
const usageLogs: UsageLog[] = []

export const AIUsageManager = {
  checkQuota: async (userId: string, isMockInterview = false): Promise<{ allowed: boolean; reason?: string }> => {
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    // 1. Global Daily Quota Check
    const globalCount = usageLogs.filter((l) => l.createdAt >= startOfDay).length
    if (globalCount >= (AI_CONFIG?.quotas?.maxGlobalCallsPerDay || 500)) {
      return {
        allowed: false,
        reason: "Global daily AI request limit reached for today. Quota resets at midnight.",
      }
    }

    // 2. Student Daily Quota Check
    const studentCount = usageLogs.filter(
      (l) => l.userId === userId && l.createdAt >= startOfDay
    ).length
    if (studentCount >= (AI_CONFIG?.quotas?.maxCallsPerStudentPerDay || 30)) {
      return {
        allowed: false,
        reason: `You have reached your daily practice limit of ${AI_CONFIG?.quotas?.maxCallsPerStudentPerDay || 30} AI interactions. Quota resets at midnight.`,
      }
    }

    // 3. Weekly Mock Interview Check (if applicable)
    if (isMockInterview) {
      const startOfWeek = new Date(now)
      startOfWeek.setDate(now.getDate() - 7)

      const weeklyMocks = usageLogs.filter(
        (l) => l.userId === userId && l.feature === "mock_interview" && l.createdAt >= startOfWeek
      ).length

      if (weeklyMocks >= (AI_CONFIG?.quotas?.maxMockInterviewsPerStudentPerWeek || 5)) {
        return {
          allowed: false,
          reason: `You have used your ${AI_CONFIG?.quotas?.maxMockInterviewsPerStudentPerWeek || 5} full AI mock sessions for this week.`,
        }
      }
    }

    return { allowed: true }
  },

  logUsage: async (params: {
    userId: string
    provider: string
    model: string
    feature: string
    inputTokens: number
    outputTokens: number
    latencyMs: number
  }) => {
    const id = "ai-log-" + Date.now() + "-" + Math.floor(1000 + Math.random() * 9000)
    usageLogs.push({
      id,
      userId: params.userId,
      provider: params.provider,
      model: params.model,
      feature: params.feature,
      inputTokens: params.inputTokens,
      outputTokens: params.outputTokens,
      costUsd: 0, // strictly zero-cost
      latencyMs: params.latencyMs,
      createdAt: new Date(),
    })
  },

  getStudentUsageToday: async (userId: string) => {
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    const used = usageLogs.filter(
      (l) => l.userId === userId && l.createdAt >= startOfDay
    ).length
    const limit = AI_CONFIG?.quotas?.maxCallsPerStudentPerDay || 30

    return {
      usedToday: used,
      limitDaily: limit,
      remainingToday: Math.max(0, limit - used),
    }
  },

  getGlobalUsageToday: () => {
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return usageLogs.filter((l) => l.createdAt >= startOfDay).length
  },

  getAllLogs: () => [...usageLogs],
}
