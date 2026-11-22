export interface AIMessage {
  role: "system" | "user" | "assistant"
  content: string
}

export interface AIRequestOptions {
  messages: AIMessage[]
  systemPrompt?: string
  temperature?: number
  maxTokens?: number
  responseFormat?: "json" | "text"
  timeoutMs?: number
  userId?: string
  feature?: string
  modelOverride?: string
}

export interface AIResponse {
  provider: string
  model: string
  success: boolean
  content: string
  usage: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  latencyMs: number
  error: string | null
}

export interface AIProvider {
  name: string
  isAvailable(): Promise<boolean>
  generateCompletion(options: AIRequestOptions): Promise<AIResponse>
}
