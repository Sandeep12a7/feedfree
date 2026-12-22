package io.github.sandeep12a7.feedfree.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class SettingsTest {
    @Test fun roundTrip() {
        val s = Policy.snooze(Settings(favorites = listOf("b12")), TargetApp.X, 5, 1000)
            .withApp(TargetApp.INSTAGRAM) { it.copy(homeFeed = false) }
            .copy(schedule = Schedule(true, listOf(6, 7), "22:00", "06:00"), scrollGuardMinutes = 7)
        assertEquals(s, Settings.fromJson(s.toJson()))
    }

    @Test fun badOrMissingDataFallsBackSafely() {
        assertEquals(Settings(), Settings.fromJson(null))
        assertEquals(Settings(), Settings.fromJson("not json"))
        val repaired = Settings.fromJson(
            """{"enabled":false,"apps":{"youtube":{"homeFeed":false},"myspace":{}},"scrollGuardMinutes":900,
               "schedule":{"enabled":true,"days":[9,1,1,3],"start":"25:00","end":"7pm"},"cardKinds":[],"future":1}""",
        )
        assertEquals(false, repaired.enabled)
        assertEquals(false, repaired.app(TargetApp.YOUTUBE).homeFeed)
        assertEquals(TargetApp.entries.map { it.id }.toSet(), repaired.apps.keys, "unknown apps dropped, missing added")
        assertEquals(60, repaired.scrollGuardMinutes)
        assertEquals(listOf(1, 3), repaired.schedule.days)
        assertEquals("09:00", repaired.schedule.start)
        assertEquals("18:00", repaired.schedule.end)
        assertEquals(CardKind.entries.toSet(), repaired.cardKinds, "never an empty deck")
    }

    @Test fun defaultsAreOnForEveryApp() {
        val s = Settings()
        assertTrue(TargetApp.entries.all { s.app(it) == AppSettings() })
        assertEquals(3, s.scrollGuardMinutes)
    }
}
