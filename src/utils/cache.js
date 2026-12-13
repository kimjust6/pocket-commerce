/**
 * Store a key-value pair in a Map with bounded LRU-style eviction.
 */
export function setBoundedCache(cache, key, value, maxSize = 25) {
  if (!key) return
  if (cache.has(key)) {
    cache.delete(key)
  }
  cache.set(key, value)
  while (cache.size > maxSize) {
    const oldestKey = cache.keys().next().value
    cache.delete(oldestKey)
  }
}

/**
 * Retrieve a key from a bounded cache and refresh its recency.
 */
export function getBoundedCache(cache, key) {
  if (!key || !cache.has(key)) return undefined
  const value = cache.get(key)
  cache.delete(key)
  cache.set(key, value)
  return value
}
