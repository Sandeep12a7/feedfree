package io.github.sandeep12a7.feedfree.service

import android.accessibilityservice.AccessibilityService
import android.graphics.Rect
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import io.github.sandeep12a7.feedfree.FeedFreeApp
import io.github.sandeep12a7.feedfree.core.Box
import io.github.sandeep12a7.feedfree.core.FeedRules
import io.github.sandeep12a7.feedfree.core.NodeAccess
import io.github.sandeep12a7.feedfree.core.Policy
import io.github.sandeep12a7.feedfree.core.ScreenReader
import io.github.sandeep12a7.feedfree.core.ScrollGuard
import io.github.sandeep12a7.feedfree.core.TargetApp
import io.github.sandeep12a7.feedfree.cover.CoverController
import io.github.sandeep12a7.feedfree.cover.CoverReason
import io.github.sandeep12a7.feedfree.data.Store
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.launch
import java.time.LocalDateTime

/**
 * Watches which app is in front. In the six supported apps it reads the
 * screen's layout (view ids and the selected tab, never text from posts or
 * messages), covers a feed with the FeedFree card, and counts non-stop
 * scrolling for the scroll guard. Everything stays on the phone.
 */
class FeedFreeService : AccessibilityService() {
    private lateinit var store: Store
    private lateinit var cover: CoverController
    private val handler = Handler(Looper.getMainLooper())
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val guards = HashMap<TargetApp, Pair<Int, ScrollGuard>>()
    private var foreground: TargetApp? = null
    private var lastBarTop: Int? = null
    private var checkQueued = false

    private val check = Runnable {
        checkQueued = false
        evaluate()
    }

    // While a supported app is in front, look again now and then: a pause or a
    // schedule may end while nothing on screen changes.
    private val heartbeat = object : Runnable {
        override fun run() {
            if (foreground == null) return
            evaluate()
            handler.postDelayed(this, HEARTBEAT_MS)
        }
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        store = (application as FeedFreeApp).store
        cover = CoverController(this, store).also { it.onDismissed = { app -> guards.remove(app) } }
        scope.launch { store.settings.drop(1).collect { queueCheck(0) } }
        queueCheck(0)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        if (!::store.isInitialized) return
        val pkg = event.packageName?.toString() ?: return
        if (pkg == packageName) return
        val app = TargetApp.fromPackage(pkg)
        when (event.eventType) {
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> queueCheck(60)
            AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED -> if (app != null) queueCheck(300)
            AccessibilityEvent.TYPE_VIEW_SCROLLED -> if (app != null) {
                onScrolled(app)
                queueCheck(300)
            }
        }
    }

    /** Many events arrive together; one look at the screen covers them all. */
    private fun queueCheck(delayMs: Long) {
        if (checkQueued && delayMs > 0) return
        handler.removeCallbacks(check)
        checkQueued = true
        handler.postDelayed(check, delayMs)
    }

    private fun evaluate() {
        val root = rootInActiveWindow ?: return
        try {
            val pkg = root.packageName?.toString() ?: return
            if (pkg == packageName) return cover.hide()
            val app = TargetApp.fromPackage(pkg)
            if (app == null) return leftApps()
            if (foreground != app) {
                foreground?.let { guards.remove(it) }
                val wasNone = foreground == null
                foreground = app
                if (wasNone) handler.postDelayed(heartbeat, HEARTBEAT_MS)
            }

            val settings = store.settings.value
            val now = System.currentTimeMillis()
            val local = LocalDateTime.now()
            val read = ScreenReader.read(pkg, root, NodeInfoAccess, cover.screenHeight())
            lastBarTop = read.bottomBarTop
            val surface = FeedRules.detect(read.snapshot)
            val showing = cover.showing

            when {
                surface != null && Policy.shouldCover(settings, app, surface, now, local) ->
                    cover.show(app, CoverReason.Feed(surface), read.bottomBarTop)
                showing == null -> Unit
                showing.app != app || showing.reason is CoverReason.Feed || !Policy.isActive(settings, app, now, local) ->
                    cover.hide()
                // A scroll-guard card stays until the person chooses what to do
            }
        } finally {
            release(root)
        }
    }

    private fun leftApps() {
        if (foreground != null) {
            guards.clear()
            foreground = null
            handler.removeCallbacks(heartbeat)
        }
        cover.hide()
    }

    private fun onScrolled(app: TargetApp) {
        if (cover.showing != null) return
        val settings = store.settings.value
        val now = System.currentTimeMillis()
        if (!Policy.scrollGuardOn(settings, app, now, LocalDateTime.now())) {
            guards.remove(app)
            return
        }
        val minutes = settings.scrollGuardMinutes
        val guard = guards[app]?.takeIf { it.first == minutes }?.second
            ?: ScrollGuard(minutes * Policy.MINUTE).also { guards[app] = minutes to it }
        if (guard.onScroll(now)) {
            guard.reset()
            cover.show(app, CoverReason.ScrollGuard(minutes), lastBarTop)
        }
    }

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        scope.cancel()
        if (::cover.isInitialized) cover.hide()
        super.onDestroy()
    }

    private object NodeInfoAccess : NodeAccess<AccessibilityNodeInfo> {
        private val rect = Rect()
        override fun childCount(node: AccessibilityNodeInfo) = node.childCount
        override fun child(node: AccessibilityNodeInfo, index: Int): AccessibilityNodeInfo? = node.getChild(index)
        override fun viewId(node: AccessibilityNodeInfo): String? = node.viewIdResourceName
        override fun isSelected(node: AccessibilityNodeInfo) = node.isSelected
        override fun isVisible(node: AccessibilityNodeInfo) = node.isVisibleToUser
        override fun description(node: AccessibilityNodeInfo): CharSequence? = node.contentDescription
        override fun bounds(node: AccessibilityNodeInfo): Box {
            node.getBoundsInScreen(rect)
            return Box(rect.left, rect.top, rect.right, rect.bottom)
        }
        override fun release(node: AccessibilityNodeInfo) = FeedFreeService.release(node)
    }

    companion object {
        private const val HEARTBEAT_MS = 20_000L

        /** Nodes are pooled before Android 13 and must be handed back. */
        @Suppress("DEPRECATION")
        fun release(node: AccessibilityNodeInfo) {
            if (Build.VERSION.SDK_INT < 33) runCatching { node.recycle() }
        }
    }
}
