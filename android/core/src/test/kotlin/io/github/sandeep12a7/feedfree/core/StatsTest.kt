package io.github.sandeep12a7.feedfree.core

import java.time.LocalDate
import kotlin.test.Test
import kotlin.test.assertEquals

class StatsTest {
    private val day = LocalDate.of(2026, 12, 22)

    @Test fun countsResetEachDay() {
        val s = Stats().addCovered(day).addCovered(day)
        assertEquals(2, s.coveredToday(day))
        assertEquals(0, s.coveredToday(day.plusDays(1)))
    }

    @Test fun winsBuildAStreakOnConsecutiveDays() {
        var s = Stats().addWin(day).addWin(day)
        assertEquals(1, s.currentStreak(day))
        assertEquals(2, s.winsToday(day))
        s = s.addWin(day.plusDays(1))
        assertEquals(2, s.currentStreak(day.plusDays(1)))
        assertEquals(2, s.currentStreak(day.plusDays(2)), "still counts the day after a win")
        assertEquals(0, s.currentStreak(day.plusDays(3)), "lapsed")
        assertEquals(1, s.addWin(day.plusDays(3)).currentStreak(day.plusDays(3)), "restarts")
    }

    @Test fun streaksCrossMonthEnds() {
        val s = Stats().addWin(LocalDate.of(2026, 12, 31)).addWin(LocalDate.of(2027, 1, 1))
        assertEquals(2, s.currentStreak(LocalDate.of(2027, 1, 1)))
    }

    @Test fun keepsFourteenDaysAndShowsSeven() {
        var s = Stats()
        for (back in 20 downTo 0) s = s.addCovered(day.minusDays(back.toLong()))
        assertEquals(14, s.history.size)
        val week = s.week(day)
        assertEquals(7, week.size)
        assertEquals(day, week.last().date)
        assertEquals(true, week.last().isToday)
        assertEquals("T", week.last().letter) // Tuesday
        assertEquals(1, week.first().count)
    }

    @Test fun jsonRoundTripAndBadData() {
        val s = Stats().addCovered(day).addWin(day)
        assertEquals(s, Stats.fromJson(s.toJson()))
        assertEquals(Stats(), Stats.fromJson("{oops"))
    }
}
