package io.github.sandeep12a7.feedfree.core

/** The kinds of endless feed FeedFree can cover. */
enum class Surface { SHORT_VIDEOS, HOME_FEED }

/**
 * What the accessibility service saw on screen, reduced to the few facts the
 * rules need. Nothing here is a post, a message or anyone's name: only the
 * app's own view ids and the labels of selected tabs.
 *
 * @param viewIds short resource ids of visible views, such as "reel_recycler"
 * @param selectedIds short resource ids of visible views that are selected
 * @param selectedDescriptions content descriptions of visible selected views,
 *   such as a bottom tab's "Home"
 */
data class ScreenSnapshot(
    val packageName: String,
    val viewIds: Set<String> = emptySet(),
    val selectedIds: Set<String> = emptySet(),
    val selectedDescriptions: List<String> = emptyList(),
)

/**
 * One way to recognise a feed screen. It matches when any of its signals is
 * on screen, every [requireViewIds] entry is (when given) and no [notViewIds]
 * entry is.
 */
data class SurfaceRule(
    val surface: Surface,
    val anyViewIds: Set<String> = emptySet(),
    val anySelectedIds: Set<String> = emptySet(),
    val selectedTabLabels: List<String> = emptyList(),
    val requireViewIds: Set<String> = emptySet(),
    val notViewIds: Set<String> = emptySet(),
) {
    fun matches(snapshot: ScreenSnapshot): Boolean {
        if (requireViewIds.isNotEmpty() && !snapshot.viewIds.containsAll(requireViewIds)) return false
        if (notViewIds.any { it in snapshot.viewIds }) return false
        return anyViewIds.any { it in snapshot.viewIds } ||
            anySelectedIds.any { it in snapshot.selectedIds } ||
            snapshot.selectedDescriptions.any { description -> selectedTabLabels.any { labelMatches(description, it) } }
    }

    companion object {
        /**
         * "Home" matches "Home", "home" and "Home, tab 1 of 5", but not "Homework".
         */
        fun labelMatches(description: String, label: String): Boolean {
            val text = description.trim()
            if (!text.startsWith(label, ignoreCase = true)) return false
            if (text.length == label.length) return true
            return !text[label.length].isLetterOrDigit()
        }
    }
}

/**
 * Which screens of each app are feeds.
 *
 * Short videos are recognised by the player's own view ids, which don't depend
 * on the phone's language. Home feeds are recognised by the selected bottom
 * tab. Apps change their layouts, so these are best-effort; the scroll guard
 * (see [ScrollGuard]) covers what a rule misses.
 */
object FeedRules {
    val rules: Map<TargetApp, List<SurfaceRule>> = mapOf(
        TargetApp.YOUTUBE to listOf(
            SurfaceRule(
                Surface.SHORT_VIDEOS,
                anyViewIds = setOf("reel_recycler", "reel_player_page_container", "reel_watch_player", "shorts_container"),
            ),
            SurfaceRule(Surface.HOME_FEED, selectedTabLabels = listOf("Home"), requireViewIds = setOf("pivot_bar")),
        ),
        TargetApp.INSTAGRAM to listOf(
            SurfaceRule(
                Surface.SHORT_VIDEOS,
                anyViewIds = setOf("clips_viewer_view_pager", "clips_video_container", "clips_viewer_container"),
            ),
            SurfaceRule(Surface.HOME_FEED, anySelectedIds = setOf("feed_tab"), selectedTabLabels = listOf("Home")),
        ),
        TargetApp.X to listOf(
            SurfaceRule(Surface.HOME_FEED, selectedTabLabels = listOf("Home")),
        ),
        TargetApp.REDDIT to listOf(
            SurfaceRule(Surface.HOME_FEED, selectedTabLabels = listOf("Home", "Popular")),
        ),
        TargetApp.LINKEDIN to listOf(
            SurfaceRule(Surface.HOME_FEED, selectedTabLabels = listOf("Home")),
        ),
        TargetApp.FACEBOOK to listOf(
            SurfaceRule(Surface.SHORT_VIDEOS, selectedTabLabels = listOf("Reels", "Video")),
            SurfaceRule(Surface.HOME_FEED, selectedTabLabels = listOf("Home")),
        ),
    )

    /** The feed on screen, short videos first, or null when it isn't one. */
    fun detect(snapshot: ScreenSnapshot): Surface? {
        val app = TargetApp.fromPackage(snapshot.packageName) ?: return null
        val forApp = rules[app].orEmpty()
        return Surface.entries.firstOrNull { surface ->
            forApp.any { it.surface == surface && it.matches(snapshot) }
        }
    }
}
