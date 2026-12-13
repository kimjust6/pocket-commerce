export const DEFAULT_AVATAR_URL = '/default-avatar.svg'

/**
 * Replaces a broken user avatar image with the local cute fallback SVG.
 * Guards against infinite error loops if the fallback itself is already set.
 */
export function handleAvatarError(event) {
  const img = event?.target
  if (!img) return
  const currentSrc = img.getAttribute('src') || img.src || ''
  if (!currentSrc.endsWith(DEFAULT_AVATAR_URL)) {
    img.src = DEFAULT_AVATAR_URL
  }
}
