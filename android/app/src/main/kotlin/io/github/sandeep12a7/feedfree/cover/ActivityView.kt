package io.github.sandeep12a7.feedfree.cover

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View

/**
 * The breathing circle (it grows on "breathe in" and shrinks on "breathe out")
 * and the eye-break ring that empties over 20 seconds, with a label inside.
 */
class ActivityView(context: Context) : View(context) {
    private val density = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(60, 255, 255, 255) }
    private val glow = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(28, 255, 255, 255) }
    private val track = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 7 * density
        color = Color.argb(50, 255, 255, 255)
    }
    private val bar = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 7 * density
        strokeCap = Paint.Cap.ROUND
        color = Color.WHITE
    }
    private val big = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textAlign = Paint.Align.CENTER
        textSize = 17 * density
        typeface = Typeface.DEFAULT_BOLD
    }
    private val small = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(215, 255, 255, 255)
        textAlign = Paint.Align.CENTER
        textSize = 12.5f * density
    }
    private val oval = RectF()

    /** 0.55 (out) to 1 (in) for the circle; null hides it. */
    var circleScale: Float? = null
        set(value) {
            field = value
            invalidate()
        }

    /** 1 (full) to 0 (done) for the ring; null hides it. */
    var ringProgress: Float? = null
        set(value) {
            field = value
            invalidate()
        }

    var label: String = ""
        set(value) {
            field = value
            invalidate()
        }

    var sublabel: String = ""
        set(value) {
            field = value
            invalidate()
        }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val size = (128 * density).toInt()
        setMeasuredDimension(size, size)
    }

    override fun onDraw(canvas: Canvas) {
        val cx = width / 2f
        val cy = height / 2f
        val radius = minOf(cx, cy) - 6 * density
        circleScale?.let {
            canvas.drawCircle(cx, cy, radius * it + 10 * density, glow)
            canvas.drawCircle(cx, cy, radius * it, fill)
        }
        ringProgress?.let {
            oval.set(cx - radius, cy - radius, cx + radius, cy + radius)
            canvas.drawArc(oval, 0f, 360f, false, track)
            canvas.drawArc(oval, -90f, 360f * it, false, bar)
        }
        canvas.drawText(label, cx, cy + 2 * density, big)
        canvas.drawText(sublabel, cx, cy + 20 * density, small)
    }
}
