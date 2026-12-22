package io.github.sandeep12a7.feedfree.core

import java.time.LocalDateTime

/** When FeedFree covers what. Pure functions of the settings and the time. */
object Policy {
    const val MINUTE = 60_000L

    fun isPaused(settings: Settings, now: Long): Boolean = settings.pausedUntil > now

    fun isSnoozed(settings: Settings, app: TargetApp, now: Long): Boolean =
        (settings.snoozedUntil[app.id] ?: 0) > now

    private fun toMinutes(hhmm: String): Int = hhmm.substring(0, 2).toInt() * 60 + hhmm.substring(3).toInt()

    /** Is [at] (local time) inside the hiding hours? */
    fun inSchedule(schedule: Schedule, at: LocalDateTime): Boolean {
        if (!schedule.enabled) return true
        val minute = at.hour * 60 + at.minute
        val day = at.dayOfWeek.value
        val start = toMinutes(schedule.start)
        val end = toMinutes(schedule.end)
        val on = { d: Int -> d in schedule.days }
        if (start == end) return on(day)
        if (start < end) return on(day) && minute >= start && minute < end
        // Overnight, such as 22:00-06:00: the early hours belong to the day it started
        val yesterday = if (day == 1) 7 else day - 1
        return (on(day) && minute >= start) || (on(yesterday) && minute < end)
    }

    /** Is FeedFree working in [app] right now? */
    fun isActive(settings: Settings, app: TargetApp, now: Long, local: LocalDateTime): Boolean =
        settings.enabled &&
            settings.app(app).enabled &&
            !isPaused(settings, now) &&
            !isSnoozed(settings, app, now) &&
            inSchedule(settings.schedule, local)

    fun shouldCover(settings: Settings, app: TargetApp, surface: Surface, now: Long, local: LocalDateTime): Boolean {
        if (!isActive(settings, app, now, local)) return false
        val a = settings.app(app)
        return when (surface) {
            Surface.SHORT_VIDEOS -> a.shortVideos && app.shortVideoName != null
            Surface.HOME_FEED -> a.homeFeed
        }
    }

    fun scrollGuardOn(settings: Settings, app: TargetApp, now: Long, local: LocalDateTime): Boolean =
        isActive(settings, app, now, local) && settings.app(app).scrollGuard

    fun pauseFor(settings: Settings, minutes: Int, now: Long): Settings =
        settings.copy(pausedUntil = now + minutes * MINUTE)

    fun resume(settings: Settings): Settings = settings.copy(pausedUntil = 0, snoozedUntil = emptyMap())

    fun snooze(settings: Settings, app: TargetApp, minutes: Int, now: Long): Settings =
        settings.copy(snoozedUntil = settings.snoozedUntil + (app.id to now + minutes * MINUTE))

    /** Drops snoozes that have ended. */
    fun tidy(settings: Settings, now: Long): Settings = settings.copy(
        pausedUntil = if (settings.pausedUntil > now) settings.pausedUntil else 0,
        snoozedUntil = settings.snoozedUntil.filterValues { it > now },
    )

    /** "4:05" for a countdown. */
    fun formatRemaining(millis: Long): String {
        val total = ((millis.coerceAtLeast(0) + 999) / 1000)
        return "${total / 60}:${(total % 60).toString().padStart(2, '0')}"
    }

}
