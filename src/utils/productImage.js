export const MISSING_IMAGE_URL = '/missing-image.svg'

/**
 * Replaces a broken product image with the local "Image Missing" fallback SVG.
 * Guards against infinite error loops if the fallback itself is already set.
 */
export function handleProductImageError(event) {
  const img = event?.target
  if (!img) return
  const currentSrc = img.getAttribute('src') || img.src || ''
  if (!currentSrc.endsWith(MISSING_IMAGE_URL)) {
    img.src = MISSING_IMAGE_URL
  }
}
