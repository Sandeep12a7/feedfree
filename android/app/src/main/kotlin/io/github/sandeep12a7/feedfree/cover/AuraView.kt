package io.github.sandeep12a7.feedfree.cover

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Shader
import android.view.View
import android.view.animation.LinearInterpolator
import kotlin.math.cos
import kotlin.math.sin

/**
 * Three soft colour blobs drifting slowly behind the card, with a dark shade
 * on top so white text stays readable. Still when motion is off.
 */
class AuraView(context: Context) : View(context) {
    private var colors = Palette.of(io.github.sandeep12a7.feedfree.core.CardKind.QUOTE)
    private var phase = 0f
    private val blobPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val shadePaint = Paint()
    private val animator = ValueAnimator.ofFloat(0f, (Math.PI * 2).toFloat()).apply {
        duration = 22_000
        repeatCount = ValueAnimator.INFINITE
        interpolator = LinearInterpolator()
        addUpdateListener {
            phase = it.animatedValue as Float
            invalidate()
        }
    }

    var motion: Boolean = true
        set(value) {
            field = value
            if (value && isAttachedToWindow) animator.start() else animator.cancel()
        }

    fun setColors(next: IntArray) {
        colors = next
        invalidate()
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        if (motion) animator.start()
    }

    override fun onDetachedFromWindow() {
        animator.cancel()
        super.onDetachedFromWindow()
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        shadePaint.shader = LinearGradient(0f, 0f, 0f, h.toFloat(), 0x4D080618, 0xB3080618.toInt(), Shader.TileMode.CLAMP)
    }

    override fun onDraw(canvas: Canvas) {
        canvas.drawColor(0xFF0B0B10.toInt())
        val w = width.toFloat()
        val h = height.toFloat()
        val r = maxOf(w, h) * 0.55f
        val spots = listOf(
            Triple(w * 0.15f + sin(phase) * w * 0.12f, h * 0.18f + cos(phase * 1.3f) * h * 0.06f, colors[0]),
            Triple(w * 0.9f + cos(phase * 0.8f) * w * 0.12f, h * 0.45f + sin(phase) * h * 0.08f, colors[1]),
            Triple(w * 0.4f + sin(phase * 1.1f) * w * 0.15f, h * 0.95f + cos(phase * 0.9f) * h * 0.05f, colors[2]),
        )
        for ((x, y, color) in spots) {
            blobPaint.shader = RadialGradient(
                x, y, r,
                intArrayOf(color, Color.argb(110, Color.red(color), Color.green(color), Color.blue(color)), Color.TRANSPARENT),
                floatArrayOf(0f, 0.45f, 1f),
                Shader.TileMode.CLAMP,
            )
            canvas.drawCircle(x, y, r, blobPaint)
        }
        canvas.drawRect(0f, 0f, w, h, shadePaint)
    }
}
