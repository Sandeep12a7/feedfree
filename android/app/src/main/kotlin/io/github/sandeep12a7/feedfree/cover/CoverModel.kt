package io.github.sandeep12a7.feedfree.cover

import io.github.sandeep12a7.feedfree.core.Card
import io.github.sandeep12a7.feedfree.core.Surface
import io.github.sandeep12a7.feedfree.core.TargetApp

/** Why the card is showing. */
sealed interface CoverReason {
    data class Feed(val surface: Surface) : CoverReason
    data class ScrollGuard(val minutes: Int) : CoverReason
}

/** Everything the card shows. */
data class CoverModel(
    val app: TargetApp,
    val reason: CoverReason,
    val card: Card,
    val streak: Int,
    val coveredToday: Int,
    val motion: Boolean,
) {
    /** "Reels covered", "Home feed covered", "3 minutes of scrolling". */
    val headline: String
        get() = when (reason) {
            is CoverReason.Feed -> when (reason.surface) {
                Surface.SHORT_VIDEOS -> "${app.shortVideoName ?: "Short videos"} covered"
                Surface.HOME_FEED -> "${app.title} home feed covered"
            }
            is CoverReason.ScrollGuard ->
                "${reason.minutes} minute${if (reason.minutes == 1) "" else "s"} of non-stop scrolling"
        }

    val statusChip: String
        get() = when {
            streak > 0 -> "🔥 $streak-day streak · $coveredToday today"
            coveredToday > 0 -> "$coveredToday feeds dodged today"
            else -> "Day one energy ✨"
        }
}

/** What the person did on the card. */
interface CoverActions {
    fun onLeave()
    fun onSnooze()
    fun onNext()
    fun onWin()
}
