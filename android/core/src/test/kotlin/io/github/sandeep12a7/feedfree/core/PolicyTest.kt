package io.github.sandeep12a7.feedfree.core

import java.time.LocalDateTime
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class PolicyTest {
    // Monday 21 December 2026
    private val monday10 = LocalDateTime.of(2026, 12, 21, 10, 0)
    private val now = 1_000_000_000L

    @Test fun defaultsCoverEverythingEverywhere() {
        val s = Settings()
        for (app in TargetApp.entries) {
            assertTrue(Policy.shouldCover(s, app, Surface.HOME_FEED, now, monday10), app.title)
            assertEquals(app.shortVideoName != null, Policy.shouldCover(s, app, Surface.SHORT_VIDEOS, now, monday10), app.title)
            assertTrue(Policy.scrollGuardOn(s, app, now, monday10))
        }
    }

    @Test fun masterSwitchAppSwitchAndSurfaceSwitches() {
        assertFalse(Policy.shouldCover(Settings(enabled = false), TargetApp.YOUTUBE, Surface.HOME_FEED, now, monday10))
        val noYt = Settings().withApp(TargetApp.YOUTUBE) { it.copy(enabled = false) }
        assertFalse(Policy.shouldCover(noYt, TargetApp.YOUTUBE, Surface.SHORT_VIDEOS, now, monday10))
        assertTrue(Policy.shouldCover(noYt, TargetApp.INSTAGRAM, Surface.SHORT_VIDEOS, now, monday10), "other apps unaffected")
        val shortsOnly = Settings().withApp(TargetApp.YOUTUBE) { it.copy(homeFeed = false) }
        assertFalse(Policy.shouldCover(shortsOnly, TargetApp.YOUTUBE, Surface.HOME_FEED, now, monday10))
        assertTrue(Policy.shouldCover(shortsOnly, TargetApp.YOUTUBE, Surface.SHORT_VIDEOS, now, monday10))
    }

    @Test fun pauseAndSnoozeEndOnTime() {
        val paused = Policy.pauseFor(Settings(), 5, now)
        assertFalse(Policy.isActive(paused, TargetApp.X, now + 4 * Policy.MINUTE, monday10))
        assertTrue(Policy.isActive(paused, TargetApp.X, now + 5 * Policy.MINUTE, monday10))
        val snoozed = Policy.snooze(Settings(), TargetApp.REDDIT, 5, now)
        assertFalse(Policy.isActive(snoozed, TargetApp.REDDIT, now + 1, monday10))
        assertTrue(Policy.isActive(snoozed, TargetApp.X, now + 1, monday10), "snooze is per app")
        assertEquals(emptyMap(), Policy.tidy(snoozed, now + 6 * Policy.MINUTE).snoozedUntil)
        assertEquals(0, Policy.resume(paused).pausedUntil)
    }

    @Test fun daytimeSchedule() {
        val s = Schedule(enabled = true, days = listOf(1, 2, 3, 4, 5), start = "09:00", end = "18:00")
        assertTrue(Policy.inSchedule(s, monday10))
        assertFalse(Policy.inSchedule(s, monday10.withHour(18)))
        assertFalse(Policy.inSchedule(s, monday10.withHour(8).withMinute(59)))
        assertFalse(Policy.inSchedule(s, monday10.minusDays(1)), "Sunday")
    }

    @Test fun overnightScheduleBelongsToTheDayItStarted() {
        val s = Schedule(enabled = true, days = listOf(5), start = "22:00", end = "06:00") // Friday nights
        val friday = LocalDateTime.of(2026, 12, 25, 23, 0)
        assertTrue(Policy.inSchedule(s, friday))
        assertTrue(Policy.inSchedule(s, friday.plusHours(5)), "Saturday 04:00 still counts as Friday night")
        assertFalse(Policy.inSchedule(s, friday.plusHours(8)))
        assertFalse(Policy.inSchedule(s, friday.minusDays(1)), "Thursday 23:00")
    }

    @Test fun equalTimesMeanAllDayAndNoDaysMeansNever() {
        assertTrue(Policy.inSchedule(Schedule(true, listOf(1), "00:00", "00:00"), monday10))
        assertFalse(Policy.inSchedule(Schedule(true, emptyList(), "09:00", "18:00"), monday10))
        assertTrue(Policy.inSchedule(Schedule(false, emptyList()), monday10), "schedule off: always")
    }

    @Test fun countdown() {
        assertEquals("5:00", Policy.formatRemaining(5 * Policy.MINUTE))
        assertEquals("0:01", Policy.formatRemaining(1))
        assertEquals("0:00", Policy.formatRemaining(-5))
        assertEquals("14:55", Policy.formatRemaining(14 * Policy.MINUTE + 55_000))
    }
}
