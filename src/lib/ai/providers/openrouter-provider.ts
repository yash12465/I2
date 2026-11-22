import { AIProvider, AIRequestOptions, AIResponse } from "../ai-provider-interface"
import { AI_CONFIG, assertZeroCostPolicy } from "../ai-config"

export class OpenRouterProvider implements AIProvider {
  public name = "openrouter"

  public async isAvailable(): Promise<boolean> {
    return Boolean(AI_CONFIG.providers.openrouter.enabled && AI_CONFIG.providers.openrouter.apiKey)
  }

  public async generateCompletion(options: AIRequestOptions): Promise<AIResponse> {
    const config = AI_CONFIG.providers.openrouter
    if (!config.apiKey) {
      throw new Error("OpenRouter API key is not configured.")
    }

    const model = options.modelOverride || config.model
    assertZeroCostPolicy(this.name, model)

    const startTime = Date.now()
    const messages: Array<{ role: string; content: string }> = []

    if (options.systemPrompt && !options.messages.some((m) => m.role === "system")) {
      messages.push({ role: "system", content: options.systemPrompt })
    }
    messages.push(...options.messages)

    const payload: Record<string, any> = {
      model,
      messages,
      max_tokens: options.maxTokens || AI_CONFIG.quotas.maxOutputTokens,
      temperature: options.temperature ?? 0.7,
    }

    if (options.responseFormat === "json") {
      payload.response_format = { type: "json_object" }
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs || AI_CONFIG.quotas.requestTimeoutMs)

    try {
      const res = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://interviewsetu.com",
          "X-Title": "InterviewSetu AI Platform",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      const data = (await res.json()) as any
      clearTimeout(timeout)
      const latencyMs = Date.now() - startTime

      if (!res.ok) {
        throw new Error(data.error?.message || `OpenRouter HTTP ${res.status}: ${res.statusText}`)
      }

      // Check cost returned by OpenRouter
      if (data.usage && typeof data.usage.cost === "number" && data.usage.cost > 0) {
        throw new Error(`Zero-cost policy breach: OpenRouter returned non-zero cost ($${data.usage.cost}). Request aborted.`)
      }

      const choice = data.choices?.[0]
      const text = choice?.message?.content || ""

      return {
        provider: this.name,
        model,
        success: true,
        content: text,
        usage: {
          inputTokens: data.usage?.prompt_tokens || 0,
          outputTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
        latencyMs,
        error: null,
      }
    } catch (err: any) {
      clearTimeout(timeout)
      throw new Error(`OpenRouter Provider Error: ${err.message}`)
    }
  }
}
