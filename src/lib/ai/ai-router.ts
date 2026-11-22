import { AIProvider, AIRequestOptions, AIResponse } from "./ai-provider-interface"
import { AI_CONFIG, assertZeroCostPolicy } from "./ai-config"
import { GeminiProvider } from "./providers/gemini-provider"
import { GroqProvider } from "./providers/groq-provider"
import { OpenRouterProvider } from "./providers/openrouter-provider"
import { NvidiaProvider } from "./providers/nvidia-provider"
import { AIUsageManager } from "./ai-usage-manager"
import { AICache } from "./ai-cache"
import { AISecurity } from "./ai-security"

class AIRouter {
  private providers: Map<string, AIProvider> = new Map()
  private cooldowns: Map<string, number> = new Map()

  constructor() {
    this.providers.set("gemini", new GeminiProvider())
    this.providers.set("groq", new GroqProvider())
    this.providers.set("openrouter", new OpenRouterProvider())
    this.providers.set("nvidia", new NvidiaProvider())
  }

  public getProvider(name: string): AIProvider | undefined {
    return this.providers.get(name)
  }

  public isCoolingDown(providerName: string): boolean {
    const until = this.cooldowns.get(providerName)
    if (!until) return false
    if (Date.now() > until) {
      this.cooldowns.delete(providerName)
      return false
    }
    return true
  }

  public setCooldown(providerName: string, minutes: number = AI_CONFIG.quotas.providerCooldownMinutes): void {
    this.cooldowns.set(providerName, Date.now() + minutes * 60 * 1000)
  }

  public async execute(
    options: AIRequestOptions,
    featureName: string,
    isMock = false
  ): Promise<AIResponse> {
    const userId = options.userId || "anonymous"

    // 1. Quota Check
    const quota = await AIUsageManager.checkQuota(userId, isMock)
    if (!quota.allowed) {
      throw new Error(quota.reason || "AI usage quota exceeded. Please try again later.")
    }

    // 2. Cache Check (if caching enabled for this request)
    const cacheKey = AICache.generateKey(featureName, {
      messages: options.messages,
      systemPrompt: options.systemPrompt,
      modelOverride: options.modelOverride,
    })

    const cached = await AICache.get<AIResponse>(cacheKey)
    if (cached) {
      return {
        ...cached,
        latencyMs: 5, // instant cache hit
      }
    }

    // 3. Determine Provider Order
    const candidateOrder = [
      AI_CONFIG.primaryProvider,
      ...AI_CONFIG.fallbacks.filter((p) => p !== AI_CONFIG.primaryProvider),
    ]

    let lastError: Error | null = null
    let attempts = 0
    const maxAttempts = 1 + AI_CONFIG.quotas.maxFallbackAttempts // 1 primary + 1 fallback

    for (const providerName of candidateOrder) {
      if (attempts >= maxAttempts) break

      const provider = this.providers.get(providerName)
      if (!provider) continue

      if (!(await provider.isAvailable())) continue
      if (this.isCoolingDown(providerName)) continue

      try {
        attempts++
        // Sanitize input messages
        const sanitizedMessages = options.messages.map((m) => ({
          ...m,
          content: AISecurity.sanitizePromptInput(m.content),
        }))

        const sanitizedOptions: AIRequestOptions = {
          ...options,
          messages: sanitizedMessages,
          systemPrompt: options.systemPrompt ? AISecurity.sanitizePromptInput(options.systemPrompt) : undefined,
        }

        const response = await provider.generateCompletion(sanitizedOptions)

        // Log usage & cache response
        await AIUsageManager.logUsage({
          userId,
          provider: response.provider,
          model: response.model,
          feature: featureName,
          inputTokens: response.usage.inputTokens,
          outputTokens: response.usage.outputTokens,
          latencyMs: response.latencyMs,
        })

        await AICache.set(cacheKey, featureName, response, response.provider, response.model)
        return response
      } catch (err: any) {
        lastError = err
        const isRateLimitOrDown = /429|503|rate|limit|overloaded|unavailable/i.test(err.message)
        if (isRateLimitOrDown) {
          this.setCooldown(providerName)
        }
      }
    }

    // If all providers failed or rate-limited:
    throw new Error(
      "AI services are temporarily unavailable because the available free usage quota has been reached. Please try again later."
    )
  }

  public getDiagnostics() {
    return {
      zeroCostMode: AI_CONFIG.zeroCostMode,
      maxSpendUsd: AI_CONFIG.maxSpendUsd,
      primaryProvider: AI_CONFIG.primaryProvider,
      providers: Array.from(this.providers.keys()).map((name) => ({
        name,
        enabled: (AI_CONFIG.providers as any)[name]?.enabled ?? false,
        coolingDown: this.isCoolingDown(name),
        model: (AI_CONFIG.providers as any)[name]?.model,
      })),
    }
  }
}

export const aiRouter = new AIRouter()
