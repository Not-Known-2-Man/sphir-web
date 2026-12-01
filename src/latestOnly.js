/**
 * Creates a monotonic request tracker so superseded async loads cannot
 * overwrite newer data, error, or loading state.
 */
export function createLatest() {
  let seq = 0
  return {
    next() {
      const id = ++seq
      return { isCurrent: () => id === seq }
    },
    invalidate() {
      seq++
    },
  }
}
