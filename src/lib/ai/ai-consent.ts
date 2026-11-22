export const AIConsent = {
  hasConsent: (userContext?: { consentToShare?: boolean; allowAIEvaluation?: boolean }): boolean => {
    if (userContext?.consentToShare === false || userContext?.allowAIEvaluation === false) {
      return false
    }
    return true
  },
}
