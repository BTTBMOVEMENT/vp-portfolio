type Plain = Record<string, unknown>

/** Gives every object in a list a `_key`, and removes empty values, so the Studio accepts it. */
export function withKeys(value: unknown, path = 'k'): unknown {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item != null)
      .map((item, i) => {
        const next = withKeys(item, `${path}${i}`)
        return next && typeof next === 'object' && !Array.isArray(next) && !('_key' in next) ? {_key: `${path}${i}`, ...next} : next
      })
  }
  if (value && typeof value === 'object') {
    const out: Plain = {}
    for (const [k, v] of Object.entries(value as Plain)) if (v != null) out[k] = withKeys(v, `${path}${k}`)
    return out
  }
  return value
}
