export function pickAllowed(
  source: unknown,
  allowedKeys: readonly string[]
): Record<string, unknown> | undefined {
  if (!source || typeof source !== 'object') return undefined

  const result: Record<string, unknown> = {}

  for (const key of allowedKeys) {
    if (key in (source as Record<string, unknown>)) {
      result[key] = (source as Record<string, unknown>)[key]
    }
  }

  return Object.keys(result).length > 0 ? result : undefined
}
