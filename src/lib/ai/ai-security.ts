export const AISecurity = {
  sanitizePromptInput: (input: string): string => {
    if (!input) return ""
    // Strip common injection patterns & control markers
    return input
      .replace(/<\|im_start\|>/gi, "")
      .replace(/<\|im_end\|>/gi, "")
      .replace(/\[INST\]/gi, "")
      .replace(/\[\/INST\]/gi, "")
      .replace(/<system>/gi, "")
      .replace(/<\/system>/gi, "")
      .replace(/ignore (previous|all) instructions/gi, "[redacted command]")
      .slice(0, 10000) // cap max length
  },

  redactPII: (text: string): string => {
    if (!text) return ""
    return text
      // Redact email addresses
      .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[candidate-email]")
      // Redact 10-12 digit phone numbers
      .replace(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, "[candidate-phone]")
  },
}
