// Next.js automatically loads environment variables into process.env


export const APPROVED_FREE_MODELS: Record<string, string[]> = {
  gemini: [
    "gemini-flash-latest",
    "gemini-2.5-flash-lite",
    "gemini-3.8-flash",
    "models/gemini-flash-latest",
    "models/gemini-2.5-flash-lite",
    "models/gemini-3.8-flash",
  ],
  groq: [
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
    "meta-llama/llama-prompt-guard-2-86m",
    "allam-2-7b",
  ],
  openrouter: [
    "nvidia/nemotron-3.5-lightning:free",
    "google/gemma-4-26b-a4b-it:free",
    "meta-llama/llama-3.3-70b-instruct:free",
  ],
  nvidia: [
    "nvidia/nemotron-3.5-lightning-30b-a3b",
    "nvidia/nemotron-3.5-super-vl-120b-a12b",
  ],
}

export const AI_CONFIG = {
  zeroCostMode: process.env.AI_ZERO_COST_MODE !== "false",
  maxSpendUsd: Number(process.env.AI_MAX_SPEND_USD || 0),
  primaryProvider: process.env.AI_PRIMARY_PROVIDER || "openrouter",
  fallbacks: (process.env.AI_PROVIDER_FALLBACKS || "nvidia,groq,gemini")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  providers: {
    gemini: {
      enabled: process.env.GEMINI_ENABLED === "true",
      apiKey: process.env.GEMINI_API_KEY || "",
      model: process.env.GEMINI_MODEL || "gemini-flash-latest",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/models",
    },
    groq: {
      enabled: process.env.GROQ_ENABLED === "true",
      apiKey: process.env.GROQ_API_KEY || "",
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      baseUrl: "https://api.groq.com/openai/v1",
    },
    openrouter: {
      enabled: process.env.OPENROUTER_ENABLED !== "false",
      apiKey: process.env.OPENROUTER_API_KEY || "",
      model: process.env.OPENROUTER_MODEL || "nvidia/nemotron-3.5-lightning:free",
      backupModel: process.env.OPENROUTER_MODEL_BACKUP || "google/gemma-4-26b-a4b-it:free",
      baseUrl: "https://openrouter.ai/api/v1",
    },
    nvidia: {
      enabled: process.env.NVIDIA_ENABLED === "true",
      apiKey: process.env.NVIDIA_API_KEY || "",
      model: process.env.NVIDIA_MODEL || "nvidia/nemotron-3.5-lightning-30b-a3b",
      visionModel: process.env.NVIDIA_VISION_MODEL || "nvidia/nemotron-3.5-super-vl-120b-a12b",
      baseUrl: "https://integrate.api.nvidia.com/v1",
    },
  },

  quotas: {
    maxMockInterviewsPerStudentPerWeek: Number(process.env.AI_MAX_MOCK_INTERVIEWS_PER_STUDENT_PER_WEEK || 2),
    maxQuestionsPerMock: Number(process.env.AI_MAX_QUESTIONS_PER_MOCK || 8),
    maxCallsPerStudentPerDay: Number(process.env.AI_MAX_AI_CALLS_PER_STUDENT_PER_DAY || 15),
    maxGlobalCallsPerDay: Number(process.env.AI_MAX_GLOBAL_CALLS_PER_DAY || 100),
    maxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS || 800),
    maxFallbackAttempts: Number(process.env.AI_MAX_FALLBACK_ATTEMPTS || 1),
    cacheTtlHours: Number(process.env.AI_CACHE_TTL_HOURS || 168),
    requestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS || 30000),
    providerCooldownMinutes: Number(process.env.AI_PROVIDER_COOLDOWN_MINUTES || 15),
    maxResumeFileSizeMb: Number(process.env.AI_MAX_RESUME_FILE_SIZE_MB || 5),
  },
}

export function assertZeroCostPolicy(providerName: string, modelId: string): void {
  if (AI_CONFIG.zeroCostMode && AI_CONFIG.maxSpendUsd > 0) {
    throw new Error("Zero-cost policy violation: AI_MAX_SPEND_USD must be 0 in zero-cost mode.")
  }

  // OpenRouter models MUST have :free suffix
  if (providerName === "openrouter" && !modelId.endsWith(":free")) {
    throw new Error(`Zero-cost policy violation: OpenRouter model '${modelId}' lacks required ':free' suffix.`)
  }

  // Check approved models list
  const approved = APPROVED_FREE_MODELS[providerName]
  if (approved && !approved.includes(modelId) && !modelId.endsWith(":free")) {
    throw new Error(`Model '${modelId}' is not an explicitly approved zero-cost model for provider '${providerName}'.`)
  }
}
