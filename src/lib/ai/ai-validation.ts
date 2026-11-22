export const AIValidation = {
  extractJson: <T = any>(rawText: string, fallback: T): T => {
    if (!rawText || !rawText.trim()) return fallback

    // 1. Try direct parse
    try {
      return JSON.parse(rawText) as T
    } catch {
      // continues
    }

    // 2. Look for ```json ... ``` blocks
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
    if (jsonMatch && jsonMatch[1]) {
      try {
        return JSON.parse(jsonMatch[1]) as T
      } catch {
        // continues
      }
    }

    // 3. Look for { ... } or [ ... ]
    const startObj = rawText.indexOf("{")
    const endObj = rawText.lastIndexOf("}")
    if (startObj !== -1 && endObj !== -1 && endObj > startObj) {
      try {
        return JSON.parse(rawText.substring(startObj, endObj + 1)) as T
      } catch {
        // continues
      }
    }

    const startArr = rawText.indexOf("[")
    const endArr = rawText.lastIndexOf("]")
    if (startArr !== -1 && endArr !== -1 && endArr > startArr) {
      try {
        return JSON.parse(rawText.substring(startArr, endArr + 1)) as T
      } catch {
        // continues
      }
    }

    return fallback
  },
}
