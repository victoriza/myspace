/**
 * v0.17 — one moment at a time. Each open of the app has room for one "extra": Buenos días, the
 * "preparing your feed" scene, the Novedades card or the install card. The first one to ask gets it;
 * the others wait for another open (nothing is lost: each is still due next time).
 */
let taken: string | null = null

export function claimMoment(name: string): boolean {
  if (taken === null || taken === name) {
    taken = name
    return true
  }
  return false
}

/** Whether a moment other than `name` already has this open. */
export const momentTakenBy = () => taken

/** A new open: tests, and (v0.26) coming back to the app on a new day. */
export function resetMoments() {
  taken = null
}
