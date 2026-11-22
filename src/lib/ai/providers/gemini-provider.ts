import { AIProvider, AIRequestOptions, AIResponse } from "../ai-provider-interface"
import { AI_CONFIG, assertZeroCostPolicy } from "../ai-config"

export class GeminiProvider implements AIProvider {
  public name = "gemini"

  public async isAvailable(): Promise<boolean> {
    return Boolean(AI_CONFIG.providers.gemini.enabled && AI_CONFIG.providers.gemini.apiKey)
  }

  public async generateCompletion(options: AIRequestOptions): Promise<AIResponse> {
    const config = AI_CONFIG.providers.gemini
    if (!config.apiKey) {
      throw new Error("Gemini API key is not configured.")
    }

    const model = options.modelOverride || config.model
    assertZeroCostPolicy(this.name, model)

    const startTime = Date.now()

    // Format messages for Gemini API
    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = []
    for (const msg of options.messages) {
      if (msg.role === "system") continue // handled in systemInstruction
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })
    }

    const systemMsg = options.messages.find((m) => m.role === "system")
    const systemPromptText = options.systemPrompt || (systemMsg ? systemMsg.content : undefined)

    const payload: Record<string, any> = {
      contents,
      generationConfig: {
        maxOutputTokens: options.maxTokens || AI_CONFIG.quotas.maxOutputTokens,
        temperature: options.temperature ?? 0.7,
      },
    }

    if (systemPromptText) {
      payload.systemInstruction = {
        parts: [{ text: systemPromptText }],
      }
    }

    if (options.responseFormat === "json") {
      payload.generationConfig.responseMimeType = "application/json"
    }

    const endpoint = `${config.baseUrl}/${model}:generateContent?key=${config.apiKey}`

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs || AI_CONFIG.quotas.requestTimeoutMs)

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      const data = (await res.json()) as any
      clearTimeout(timeout)
      const latencyMs = Date.now() - startTime

      if (!res.ok) {
        throw new Error(data.error?.message || `Gemini HTTP ${res.status}: ${res.statusText}`)
      }

      const candidate = data.candidates?.[0]
      const text = candidate?.content?.parts?.[0]?.text || ""

      return {
        provider: this.name,
        model,
        success: true,
        content: text,
        usage: {
          inputTokens: data.usageMetadata?.promptTokenCount || 0,
          outputTokens: data.usageMetadata?.candidatesTokenCount || 0,
          totalTokens: data.usageMetadata?.totalTokenCount || 0,
        },
        latencyMs,
        error: null,
      }
    } catch (err: any) {
      clearTimeout(timeout)
      throw new Error(`Gemini Provider Error: ${err.message}`)
    }
  }
}
