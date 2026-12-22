package io.github.sandeep12a7.feedfree.core

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** What FeedFree does inside one app. */
@Serializable
data class AppSettings(
    val enabled: Boolean = true,
    val shortVideos: Boolean = true,
    val homeFeed: Boolean = true,
    val scrollGuard: Boolean = true,
)

/**
 * Cover feeds only on [days] (1 = Monday … 7 = Sunday) between [start] and
 * [end], local time. An [end] before [start] runs overnight; equal times mean
 * all day on those days.
 */
@Serializable
data class Schedule(
    val enabled: Boolean = false,
    val days: List<Int> = listOf(1, 2, 3, 4, 5),
    val start: String = "09:00",
    val end: String = "18:00",
)

@Serializable
data class Settings(
    val version: Int = 1,
    /** Master switch. */
    val enabled: Boolean = true,
    /** By [TargetApp.id]. */
    val apps: Map<String, AppSettings> = TargetApp.entries.associate { it.id to AppSettings() },
    /** Feeds show everywhere until this time (epoch ms); 0 = not paused. */
    val pausedUntil: Long = 0,
    /** Feeds show in one app until this time, after "5 more minutes" on the card. */
    val snoozedUntil: Map<String, Long> = emptyMap(),
    val schedule: Schedule = Schedule(),
    /** Minutes of non-stop scrolling before the scroll guard steps in. */
    val scrollGuardMinutes: Int = DEFAULT_SCROLL_GUARD_MINUTES,
    val cardKinds: Set<CardKind> = CardKind.entries.toSet(),
    /** Keys of hearted quotes; they come up more often. */
    val favorites: List<String> = emptyList(),
    /** Animated card; false shows a still one. */
    val motion: Boolean = true,
    /** The first-run screens have been seen. */
    val onboarded: Boolean = false,
) {
    fun app(app: TargetApp): AppSettings = apps[app.id] ?: AppSettings()

    fun withApp(app: TargetApp, change: (AppSettings) -> AppSettings): Settings =
        copy(apps = apps + (app.id to change(app(app))))

    /** Repairs anything missing or out of range, so callers can trust the shape. */
    fun normalized(): Settings {
        val fixedApps = TargetApp.entries.associate { it.id to (apps[it.id] ?: AppSettings()) }
        val days = schedule.days.filter { it in 1..7 }.distinct().sorted()
        val base = Schedule()
        return copy(
            version = 1,
            apps = fixedApps,
            pausedUntil = pausedUntil.coerceAtLeast(0),
            snoozedUntil = snoozedUntil.filter { (id, until) -> TargetApp.fromId(id) != null && until > 0 },
            schedule = schedule.copy(
                days = days,
                start = if (TIME.matches(schedule.start)) schedule.start else base.start,
                end = if (TIME.matches(schedule.end)) schedule.end else base.end,
            ),
            scrollGuardMinutes = scrollGuardMinutes.coerceIn(1, 60),
            cardKinds = cardKinds.ifEmpty { CardKind.entries.toSet() },
            favorites = favorites.distinct().take(MAX_FAVORITES),
        )
    }

    fun toJson(): String = JSON.encodeToString(serializer(), this)

    companion object {
        const val DEFAULT_SCROLL_GUARD_MINUTES = 3
        const val MAX_FAVORITES = 500
        private val TIME = Regex("^([01]\\d|2[0-3]):[0-5]\\d$")
        val JSON = Json {
            ignoreUnknownKeys = true
            coerceInputValues = true
            encodeDefaults = true
        }

        /** Anything unreadable falls back to the defaults rather than failing. */
        fun fromJson(text: String?): Settings =
            if (text.isNullOrBlank()) {
                Settings()
            } else {
                runCatching { JSON.decodeFromString(serializer(), text).normalized() }.getOrDefault(Settings())
            }
    }
}
