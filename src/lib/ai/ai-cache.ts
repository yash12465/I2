import crypto from "crypto"
import { AI_CONFIG } from "./ai-config"

interface CacheEntry {
  responseJson: any
  provider: string
  model: string
  expiresAt: number
}

// In-memory cache store
const memoryCache = new Map<string, CacheEntry>()

export const AICache = {
  generateKey: (feature: string, payload: any): string => {
    const raw = `${feature}:${JSON.stringify(payload)}`
    return crypto.createHash("sha256").update(raw).digest("hex")
  },

  get: async <T = any>(cacheKey: string): Promise<T | null> => {
    try {
      const entry = memoryCache.get(cacheKey)
      if (entry) {
        if (Date.now() < entry.expiresAt) {
          return entry.responseJson as T
        } else {
          memoryCache.delete(cacheKey)
        }
      }
    } catch {
      // non-fatal
    }
    return null
  },

  set: async (cacheKey: string, feature: string, responseJson: any, provider: string, model: string): Promise<void> => {
    try {
      const ttlMs = (AI_CONFIG?.quotas?.cacheTtlHours || 24) * 60 * 60 * 1000
      memoryCache.set(cacheKey, {
        responseJson,
        provider,
        model,
        expiresAt: Date.now() + ttlMs,
      })
    } catch {
      // non-fatal
    }
  },

  clear: () => {
    memoryCache.clear()
  },
}
