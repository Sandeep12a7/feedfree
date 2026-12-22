package io.github.sandeep12a7.feedfree.core

import kotlinx.serialization.Serializable
import java.time.LocalDate

@Serializable
data class DayCount(val count: Int = 0, val wins: Int = 0)

data class DayBar(val date: LocalDate, val letter: String, val count: Int, val wins: Int, val isToday: Boolean)

/**
 * Today's numbers and the streak, stored on the phone only. [history] holds the
 * last [HISTORY_DAYS] days by ISO date. A win is finishing a challenge, a
 * breathing round or an eye break, or leaving the app from the card. The
 * streak counts days in a row with at least one win.
 */
@Serializable
data class Stats(
    val history: Map<String, DayCount> = emptyMap(),
    val streak: Int = 0,
    val lastWinDate: String? = null,
) {
    private fun trimmed(today: LocalDate): Stats {
        val oldest = today.minusDays(HISTORY_DAYS - 1L).toString()
        val end = today.toString()
        return copy(history = history.filterKeys { DATE.matches(it) && it >= oldest && it <= end })
    }

    private fun day(date: LocalDate): DayCount = history[date.toString()] ?: DayCount()

    private fun withDay(date: LocalDate, value: DayCount): Stats = copy(history = history + (date.toString() to value))

    /** One more feed screen covered today. */
    fun addCovered(today: LocalDate): Stats = trimmed(today).let { s -> s.withDay(today, s.day(today).let { it.copy(count = it.count + 1) }) }

    fun addWin(today: LocalDate): Stats {
        val s = trimmed(today)
        val withWin = s.withDay(today, s.day(today).let { it.copy(wins = it.wins + 1) })
        if (s.lastWinDate == today.toString()) return withWin
        val continues = s.lastWinDate == today.minusDays(1).toString()
        return withWin.copy(streak = if (continues) s.streak + 1 else 1, lastWinDate = today.toString())
    }

    fun coveredToday(today: LocalDate): Int = day(today).count

    fun winsToday(today: LocalDate): Int = day(today).wins

    /** The streak still counts today if the last win was yesterday; older ones have lapsed. */
    fun currentStreak(today: LocalDate): Int =
        if (lastWinDate == today.toString() || lastWinDate == today.minusDays(1).toString()) streak else 0

    /** The last 7 days, oldest first. */
    fun week(today: LocalDate): List<DayBar> = (6 downTo 0).map { back ->
        val date = today.minusDays(back.toLong())
        val v = day(date)
        DayBar(date, LETTERS[date.dayOfWeek.value - 1], v.count, v.wins, back == 0)
    }

    fun toJson(): String = Settings.JSON.encodeToString(serializer(), this)

    companion object {
        const val HISTORY_DAYS = 14
        private val DATE = Regex("^\\d{4}-\\d{2}-\\d{2}$")
        private val LETTERS = listOf("M", "T", "W", "T", "F", "S", "S")

        fun fromJson(text: String?): Stats =
            if (text.isNullOrBlank()) Stats() else runCatching { Settings.JSON.decodeFromString(serializer(), text) }.getOrDefault(Stats())
    }
}
