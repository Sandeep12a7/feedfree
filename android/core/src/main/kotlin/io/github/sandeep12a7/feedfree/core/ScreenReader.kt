package io.github.sandeep12a7.feedfree.core

/** A rectangle on screen, in pixels. */
data class Box(val left: Int, val top: Int, val right: Int, val bottom: Int) {
    val height: Int get() = bottom - top
}

/** How [ScreenReader] reads one node of the screen. On Android, an AccessibilityNodeInfo. */
interface NodeAccess<N> {
    fun childCount(node: N): Int
    fun child(node: N, index: Int): N?
    /** Full resource id, such as "com.instagram.android:id/feed_tab", or null. */
    fun viewId(node: N): String?
    fun isSelected(node: N): Boolean
    fun isVisible(node: N): Boolean
    fun description(node: N): CharSequence?
    fun bounds(node: N): Box
    /** Called once FeedFree is done with a child it got from [child]. */
    fun release(node: N) {}
}

/** The snapshot, plus where the app's bottom tab bar starts, so the card can leave the tabs usable. */
data class ScreenRead(val snapshot: ScreenSnapshot, val bottomBarTop: Int?)

/**
 * Walks the visible part of an app's screen and keeps only view ids, selected
 * views and the labels of selected tabs. It stops after [maxNodes] nodes so a
 * huge screen can't slow the phone down.
 */
object ScreenReader {
    /** Ids of bottom tab bars in the supported apps. */
    val TAB_BAR_IDS = setOf("pivot_bar", "tab_bar", "bottom_navigation", "bottom_bar", "bottom_nav")

    fun <N> read(packageName: String, root: N, access: NodeAccess<N>, screenHeight: Int, maxNodes: Int = 1500): ScreenRead {
        val ids = HashSet<String>()
        val selectedIds = HashSet<String>()
        val selectedLabels = ArrayList<String>()
        var barTop: Int? = null
        var visited = 0
        val nearBottom = { box: Box ->
            screenHeight > 0 && box.bottom >= screenHeight * 0.85 && box.top >= screenHeight * 0.6 && box.height > 0
        }
        val labels = FeedRules.rules.values.flatten().flatMap { it.selectedTabLabels }.toSet()

        fun considerBar(box: Box) {
            if (nearBottom(box)) barTop = minOf(barTop ?: box.top, box.top)
        }

        fun visit(node: N, parentBox: Box?) {
            if (visited >= maxNodes) return
            visited++
            if (!access.isVisible(node)) return
            val box = access.bounds(node)
            val id = access.viewId(node)?.substringAfter(":id/")?.takeIf { it.isNotEmpty() }
            if (id != null) {
                ids += id
                if (id in TAB_BAR_IDS) considerBar(box)
            }
            if (access.isSelected(node)) {
                if (id != null) selectedIds += id
                access.description(node)?.toString()?.trim()?.takeIf { it.isNotEmpty() }?.let { label ->
                    selectedLabels += label
                    // The selected tab's row is the tab bar
                    if (labels.any { SurfaceRule.labelMatches(label, it) }) {
                        considerBar(parentBox?.takeIf { nearBottom(it) } ?: box)
                    }
                }
            }
            for (i in 0 until access.childCount(node)) {
                if (visited >= maxNodes) break
                val child = access.child(node, i) ?: continue
                try {
                    visit(child, box)
                } finally {
                    access.release(child)
                }
            }
        }

        visit(root, null)
        return ScreenRead(ScreenSnapshot(packageName, ids, selectedIds, selectedLabels), barTop)
    }
}
