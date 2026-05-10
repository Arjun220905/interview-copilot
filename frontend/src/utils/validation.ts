/**
 * Validates Google Meet URLs
 * Accepts formats:
 * - https://meet.google.com/abc-defg-hij
 * - https://meet.google.com/abc-defg-hij-klm
 * - https://meet.google.com/lookup/abcdefgh
 */
export function validateGoogleMeetUrl(url: string): boolean {
  if (!url || typeof url !== 'string') {
    return false
  }

  const trimmedUrl = url.trim()

  const meetPatterns = [
    /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/,
    /^https:\/\/meet\.google\.com\/[a-z0-9-]+$/,
  ]

  return meetPatterns.some(pattern => pattern.test(trimmedUrl))
}
