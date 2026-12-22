package io.github.sandeep12a7.feedfree.cover

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.graphics.PixelFormat
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.view.Gravity
import android.view.WindowManager
import io.github.sandeep12a7.feedfree.core.Card
import io.github.sandeep12a7.feedfree.core.Cards
import io.github.sandeep12a7.feedfree.core.Policy
import io.github.sandeep12a7.feedfree.core.TargetApp
import io.github.sandeep12a7.feedfree.data.Store
import java.time.LocalDate

/**
 * Puts the card over a feed and takes it away. The card covers the screen down
 * to the app's bottom tab bar when there is one, so Messages, Search and the
 * other tabs stay one tap away. While it shows, FeedFree holds audio focus, so
 * a Reel or Short playing underneath pauses.
 */
class CoverController(private val service: AccessibilityService, private val store: Store) : CoverActions {
    data class Showing(val app: TargetApp, val reason: CoverReason)

    var showing: Showing? = null
        private set

    private val windowManager = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val audio = service.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var view: CoverView? = null
    private var params: WindowManager.LayoutParams? = null
    private var card: Card? = null
    private var focusRequest: AudioFocusRequest? = null

    /** Called after the person leaves or snoozes, so the service can reset its scroll timers. */
    var onDismissed: (TargetApp) -> Unit = {}

    fun show(app: TargetApp, reason: CoverReason, bottomBarTop: Int?) {
        val height = heightFor(bottomBarTop)
        val current = showing
        if (current != null && current.app == app && current.reason == reason) {
            params?.let {
                if (it.height != height) {
                    it.height = height
                    runCatching { windowManager.updateViewLayout(view, it) }
                }
            }
            return
        }
        val firstShow = current == null || current.app != app
        showing = Showing(app, reason)
        if (firstShow) store.addCovered()
        if (card == null || firstShow) card = pickCard(exceptKey = card?.key)
        val v = view ?: CoverView(service, this).also { created ->
            val lp = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                height,
                WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT,
            ).apply {
                gravity = Gravity.TOP or Gravity.START
                if (Build.VERSION.SDK_INT >= 28) {
                    layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                }
                title = "FeedFree"
            }
            runCatching { windowManager.addView(created, lp) }.onFailure { return }
            view = created
            params = lp
            holdAudio()
        }
        params?.let {
            if (it.height != height) {
                it.height = height
                runCatching { windowManager.updateViewLayout(v, it) }
            }
        }
        v.show(model(app, reason))
    }

    fun hide() {
        view?.let { runCatching { windowManager.removeViewImmediate(it) } }
        view = null
        params = null
        showing = null
        releaseAudio()
    }

    private fun model(app: TargetApp, reason: CoverReason): CoverModel {
        val stats = store.stats.value
        val today = LocalDate.now()
        return CoverModel(
            app = app,
            reason = reason,
            card = card ?: Cards.FALLBACK,
            streak = stats.currentStreak(today),
            coveredToday = stats.coveredToday(today),
            motion = store.settings.value.motion && !animationsOff(),
        )
    }

    private fun pickCard(exceptKey: String?): Card {
        val settings = store.settings.value
        val deck = Cards.buildDeck(settings.cardKinds, store.library)
        val recent = store.recentCards
        val next = Cards.pick(deck, recent, settings.favorites, exceptKey) ?: Cards.FALLBACK
        if (next !== Cards.FALLBACK) store.recentCards = listOf(next.key) + recent.filter { it != next.key }
        return next
    }

    /** Leave room for the tab bar only when it's really at the bottom, not when a sheet is open. */
    private fun heightFor(bottomBarTop: Int?): Int {
        val screen = screenHeight()
        return if (bottomBarTop != null && bottomBarTop > screen * 0.6) bottomBarTop else WindowManager.LayoutParams.MATCH_PARENT
    }

    fun screenHeight(): Int = if (Build.VERSION.SDK_INT >= 30) {
        windowManager.currentWindowMetrics.bounds.height()
    } else {
        val metrics = android.util.DisplayMetrics()
        @Suppress("DEPRECATION")
        windowManager.defaultDisplay.getRealMetrics(metrics)
        metrics.heightPixels
    }

    private fun animationsOff(): Boolean = runCatching {
        android.provider.Settings.Global.getFloat(service.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }.getOrDefault(false)

    private fun holdAudio() {
        if (Build.VERSION.SDK_INT < 26) return
        val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).build())
            .setOnAudioFocusChangeListener { }
            .build()
        audio.requestAudioFocus(request)
        focusRequest = request
    }

    private fun releaseAudio() {
        focusRequest?.let { audio.abandonAudioFocusRequest(it) }
        focusRequest = null
    }

    // ------------------------------------------------------------ CoverActions

    override fun onLeave() {
        val app = showing?.app
        store.addWin()
        service.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME)
        hide()
        app?.let(onDismissed)
    }

    override fun onSnooze() {
        val app = showing?.app ?: return
        store.updateSettings { Policy.snooze(it, app, SNOOZE_MINUTES, System.currentTimeMillis()) }
        hide()
        onDismissed(app)
    }

    override fun onNext() {
        val current = showing ?: return
        card = pickCard(exceptKey = card?.key)
        view?.show(model(current.app, current.reason))
    }

    override fun onWin() {
        store.addWin()
    }

    companion object {
        const val SNOOZE_MINUTES = 5
    }
}
