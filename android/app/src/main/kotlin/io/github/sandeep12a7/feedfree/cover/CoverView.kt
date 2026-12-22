package io.github.sandeep12a7.feedfree.cover

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.content.res.ColorStateList
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.accessibility.AccessibilityEvent
import android.view.animation.AccelerateDecelerateInterpolator
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import io.github.sandeep12a7.feedfree.core.CardKind
import io.github.sandeep12a7.feedfree.core.Cards
import kotlin.random.Random

/**
 * The card that covers a feed. Plain views (no app theme exists inside an
 * accessibility overlay). Dark aura background, the card's text in the middle,
 * and the actions at the bottom within thumb reach.
 */
@SuppressLint("ViewConstructor", "SetTextI18n")
class CoverView(context: Context, private val actions: CoverActions) : FrameLayout(context) {
    private val density = resources.displayMetrics.density
    private fun dp(v: Float) = (v * density).toInt()

    private val aura = AuraView(context)
    private val kindChip = chip()
    private val status = TextView(context).apply {
        setTextColor(Color.argb(235, 255, 255, 255))
        textSize = 13f
        typeface = Typeface.DEFAULT_BOLD
        maxLines = 1
        ellipsize = TextUtils.TruncateAt.END
        gravity = Gravity.END
    }
    private val headline = TextView(context).apply {
        setTextColor(Color.argb(190, 255, 255, 255))
        textSize = 14f
        letterSpacing = 0.02f
        gravity = Gravity.CENTER
    }
    private val text = TextView(context).apply {
        setTextColor(Color.WHITE)
        typeface = Typeface.create("sans-serif", Typeface.BOLD)
        gravity = Gravity.CENTER
        setLineSpacing(0f, 1.15f)
        setShadowLayer(18f, 0f, 2f, Color.argb(70, 0, 0, 0))
        accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
    }
    private val source = TextView(context).apply {
        setTextColor(Color.argb(210, 255, 255, 255))
        textSize = 15f
        typeface = Typeface.DEFAULT_BOLD
        gravity = Gravity.CENTER
    }
    private val activity = ActivityView(context).apply { visibility = GONE }
    private val primary = pill(filled = true)
    private val next = pill(filled = false)
    private val snooze = pill(filled = false)
    private val leaveLink = Button(context).apply {
        isAllCaps = false
        textSize = 15f
        setTextColor(Color.argb(225, 255, 255, 255))
        background = null
        typeface = Typeface.DEFAULT_BOLD
    }

    private val handler = Handler(Looper.getMainLooper())
    private var model: CoverModel? = null
    private var running: Runnable? = null
    private var celebrating = false
    private var breathAnimator: ValueAnimator? = null

    private val column = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER_HORIZONTAL
    }

    init {
        addView(aura, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        val top = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            addView(kindChip, LinearLayout.LayoutParams(WRAP, WRAP))
            addView(status, LinearLayout.LayoutParams(0, WRAP, 1f).apply { marginStart = dp(12f) })
        }
        val middle = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            addView(headline, LinearLayout.LayoutParams(MATCH, WRAP).apply { bottomMargin = dp(18f) })
            addView(text, LinearLayout.LayoutParams(MATCH, WRAP))
            addView(activity, LinearLayout.LayoutParams(WRAP, WRAP).apply { topMargin = dp(22f) })
            addView(source, LinearLayout.LayoutParams(MATCH, WRAP).apply { topMargin = dp(14f) })
        }
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            addView(next, LinearLayout.LayoutParams(0, dp(52f), 1f))
            addView(snooze, LinearLayout.LayoutParams(0, dp(52f), 1f).apply { marginStart = dp(12f) })
        }
        column.addView(top, LinearLayout.LayoutParams(MATCH, WRAP))
        column.addView(middle, LinearLayout.LayoutParams(MATCH, 0, 1f))
        column.addView(primary, LinearLayout.LayoutParams(MATCH, dp(56f)))
        column.addView(row, LinearLayout.LayoutParams(MATCH, WRAP).apply { topMargin = dp(12f) })
        column.addView(leaveLink, LinearLayout.LayoutParams(WRAP, dp(48f)).apply { topMargin = dp(4f) })
        addView(column, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        column.setPadding(dp(24f), dp(20f), dp(24f), dp(20f))

        // Clear of the status bar, the camera cut-out and the gesture bar
        setOnApplyWindowInsetsListener { _, insets ->
            val bars = if (android.os.Build.VERSION.SDK_INT >= 30) {
                insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                    .let { intArrayOf(it.top, it.bottom) }
            } else {
                @Suppress("DEPRECATION")
                intArrayOf(insets.systemWindowInsetTop, insets.systemWindowInsetBottom)
            }
            column.setPadding(dp(24f), bars[0] + dp(16f), dp(24f), maxOf(bars[1], dp(8f)) + dp(12f))
            insets
        }

        next.text = "↻  Next"
        snooze.text = "5 more min"
        next.setOnClickListener { if (!celebrating) actions.onNext() }
        snooze.setOnClickListener { actions.onSnooze() }
        leaveLink.setOnClickListener { actions.onLeave() }
        primary.setOnClickListener { onPrimary() }
        isClickable = true // touches on the card never reach the feed underneath
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
    }

    fun show(next: CoverModel) {
        val changed = model?.card?.key != next.card.key || model?.reason != next.reason
        model = next
        if (!changed) {
            status.text = next.statusChip
            return
        }
        stopActivity()
        celebrating = false
        val card = next.card
        aura.motion = next.motion
        aura.setColors(Palette.of(card.kind))
        kindChip.text = Palette.tag(card.kind, Cards.isOwnLine(card))
        status.text = next.statusChip
        headline.text = next.headline
        text.text = card.text
        text.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeFor(card.text))
        source.text = if (Cards.isOwnLine(card)) "" else "— ${card.source}"
        source.visibility = if (source.text.isEmpty()) GONE else VISIBLE
        activity.visibility = GONE
        primary.isEnabled = true
        primary.text = when (card.kind) {
            CardKind.QUOTE -> "Close ${next.app.title}"
            CardKind.CHALLENGE -> "Done  ✓"
            CardKind.BREATHE -> "Start"
            CardKind.EYES -> "Start 20 s"
        }
        leaveLink.text = "Close ${next.app.title}"
        leaveLink.visibility = if (card.kind == CardKind.QUOTE) GONE else VISIBLE
        if (next.motion) {
            text.alpha = 0f
            text.translationY = dp(10f).toFloat()
            text.animate().alpha(1f).translationY(0f).setDuration(320).start()
        }
        announceForAccessibility("${next.headline}. ${card.text}")
    }

    private fun sizeFor(value: String): Float = when {
        value.length <= 60 -> 30f
        value.length <= 110 -> 26f
        value.length <= 170 -> 22f
        else -> 19f
    }

    private fun onPrimary() {
        val m = model ?: return
        if (celebrating) return
        when (m.card.kind) {
            CardKind.QUOTE -> actions.onLeave()
            CardKind.CHALLENGE -> win()
            CardKind.BREATHE -> if (running != null) stopAndReset() else breathe()
            CardKind.EYES -> if (running != null) stopAndReset() else eyes()
        }
    }

    /** A finished challenge, breath or eye break: cheer, count it, then the next card. */
    private fun win() {
        stopActivity()
        celebrating = true
        actions.onWin()
        activity.visibility = GONE
        text.setTextSize(TypedValue.COMPLEX_UNIT_SP, 30f)
        text.text = Palette.CHEERS[Random.nextInt(Palette.CHEERS.size)]
        source.visibility = GONE
        primary.isEnabled = false
        if (model?.motion == true) {
            text.scaleX = 0.9f
            text.scaleY = 0.9f
            text.animate().scaleX(1f).scaleY(1f).setDuration(380).start()
        }
        handler.postDelayed({
            celebrating = false
            primary.isEnabled = true
            model = model?.let { null } // redraw even if the next card is the same one
            actions.onNext()
        }, 1_800)
    }

    private fun breathe() {
        val phases = listOf("Breathe in" to 1f, "Hold" to 1f, "Breathe out" to 0.55f, "Hold" to 0.55f)
        val rounds = 4
        var step = 0
        var left = 4
        activity.visibility = VISIBLE
        activity.ringProgress = null
        activity.circleScale = 0.55f
        primary.text = "Stop"
        val motion = model?.motion == true
        fun showStep() {
            val (label, target) = phases[step % 4]
            activity.label = label
            activity.sublabel = "${left}s · round ${step / 4 + 1}/$rounds"
            if (left == 4) {
                breathAnimator?.cancel()
                if (motion) {
                    breathAnimator = ValueAnimator.ofFloat(activity.circleScale ?: 0.55f, target).apply {
                        duration = 4_000
                        interpolator = AccelerateDecelerateInterpolator()
                        addUpdateListener { activity.circleScale = it.animatedValue as Float }
                        start()
                    }
                } else {
                    activity.circleScale = target
                }
            }
        }
        showStep()
        val tick = object : Runnable {
            override fun run() {
                left--
                if (left == 0) {
                    step++
                    left = 4
                    if (step >= rounds * 4) return win()
                }
                showStep()
                handler.postDelayed(this, 1_000)
            }
        }
        running = tick
        handler.postDelayed(tick, 1_000)
    }

    private fun eyes() {
        val total = 20
        var left = total
        activity.visibility = VISIBLE
        activity.circleScale = null
        activity.ringProgress = 1f
        activity.label = "$left"
        activity.sublabel = "seconds"
        primary.text = "Stop"
        val tick = object : Runnable {
            override fun run() {
                left--
                if (left <= 0) return win()
                activity.ringProgress = left / total.toFloat()
                activity.label = "$left"
                handler.postDelayed(this, 1_000)
            }
        }
        running = tick
        handler.postDelayed(tick, 1_000)
    }

    private fun stopActivity() {
        running?.let { handler.removeCallbacks(it) }
        running = null
        breathAnimator?.cancel()
        breathAnimator = null
    }

    private fun stopAndReset() {
        stopActivity()
        val m = model ?: return
        model = null
        show(m)
    }

    override fun onDetachedFromWindow() {
        stopActivity()
        handler.removeCallbacksAndMessages(null)
        super.onDetachedFromWindow()
    }

    override fun onInitializeAccessibilityEvent(event: AccessibilityEvent) {
        super.onInitializeAccessibilityEvent(event)
        event.className = FrameLayout::class.java.name
    }

    // ------------------------------------------------------------ pieces

    private fun chip() = TextView(context).apply {
        setTextColor(Color.WHITE)
        textSize = 12f
        typeface = Typeface.DEFAULT_BOLD
        letterSpacing = 0.08f
        setPadding(dp(12f), dp(7f), dp(12f), dp(7f))
        background = GradientDrawable().apply {
            cornerRadius = dp(99f).toFloat()
            setColor(Color.argb(46, 255, 255, 255))
        }
    }

    private fun pill(filled: Boolean) = Button(context).apply {
        isAllCaps = false
        textSize = 16f
        typeface = Typeface.DEFAULT_BOLD
        stateListAnimator = null
        setTextColor(if (filled) 0xFF1B1340.toInt() else Color.WHITE)
        val shape = GradientDrawable().apply {
            cornerRadius = dp(16f).toFloat()
            if (filled) setColor(Color.WHITE) else {
                setColor(Color.argb(36, 255, 255, 255))
                setStroke(dp(1f), Color.argb(90, 255, 255, 255))
            }
        }
        background = RippleDrawable(ColorStateList.valueOf(Color.argb(60, 128, 128, 128)), shape, null)
        minHeight = dp(48f)
    }

    companion object {
        private const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT
        private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
    }
}
