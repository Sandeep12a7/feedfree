package io.github.sandeep12a7.feedfree.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class ScrollGuardTest {
    @Test fun steadyScrollingTripsAtTheLimit() {
        val g = ScrollGuard(limitMillis = 60_000, gapMillis = 10_000)
        var t = 0L
        while (t < 60_000) {
            assertFalse(g.onScroll(t), "at $t")
            t += 5_000
        }
        assertTrue(g.onScroll(60_000))
        assertEquals(60_000, g.elapsed(60_000))
    }

    @Test fun aPauseStartsANewSession() {
        val g = ScrollGuard(limitMillis = 60_000, gapMillis = 10_000)
        g.onScroll(0)
        g.onScroll(50_000 - 15_000)
        assertFalse(g.onScroll(61_000), "the 15 s gap restarted the count")
        assertEquals(0, g.elapsed(61_000 + 11_000), "gap reached: no session")
    }

    @Test fun resetClearsTheSession() {
        val g = ScrollGuard(limitMillis = 1_000, gapMillis = 10_000)
        g.onScroll(0)
        assertTrue(g.onScroll(1_000))
        g.reset()
        assertFalse(g.onScroll(1_500))
    }
}
