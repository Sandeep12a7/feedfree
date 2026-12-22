package io.github.sandeep12a7.feedfree.core

/**
 * Notices non-stop scrolling in one app. Scrolls less than [gapMillis] apart
 * count as one session; once a session has lasted [limitMillis], [onScroll]
 * returns true. Works in any app and any language, because it only looks at
 * when scrolling happens, never at what's on screen.
 */
class ScrollGuard(
    private val limitMillis: Long,
    private val gapMillis: Long = DEFAULT_GAP_MILLIS,
) {
    private var startedAt = NONE
    private var lastAt = NONE

    fun onScroll(now: Long): Boolean {
        if (startedAt == NONE || now - lastAt > gapMillis || now < lastAt) startedAt = now
        lastAt = now
        return now - startedAt >= limitMillis
    }

    /** How long the current session has lasted, or 0 when there is none. */
    fun elapsed(now: Long): Long =
        if (startedAt == NONE || now - lastAt > gapMillis) 0 else now - startedAt

    fun reset() {
        startedAt = NONE
        lastAt = NONE
    }

    companion object {
        const val DEFAULT_GAP_MILLIS = 30_000L
        private const val NONE = Long.MIN_VALUE
    }
}
