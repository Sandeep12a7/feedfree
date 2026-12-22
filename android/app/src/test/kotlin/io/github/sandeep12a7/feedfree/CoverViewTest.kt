package io.github.sandeep12a7.feedfree

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.widget.Button
import android.widget.TextView
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.sandeep12a7.feedfree.core.Card
import io.github.sandeep12a7.feedfree.core.CardKind
import io.github.sandeep12a7.feedfree.core.Cards
import io.github.sandeep12a7.feedfree.core.Surface
import io.github.sandeep12a7.feedfree.core.TargetApp
import io.github.sandeep12a7.feedfree.cover.CoverActions
import io.github.sandeep12a7.feedfree.cover.CoverModel
import io.github.sandeep12a7.feedfree.cover.CoverReason
import io.github.sandeep12a7.feedfree.cover.CoverView
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import android.os.Looper
import java.time.Duration

@RunWith(AndroidJUnit4::class)
@Config(sdk = [35], qualifiers = "w411dp-h891dp-xxhdpi")
class CoverViewTest {
    private val log = mutableListOf<String>()
    private val actions = object : CoverActions {
        override fun onLeave() { log += "leave" }
        override fun onSnooze() { log += "snooze" }
        override fun onNext() { log += "next" }
        override fun onWin() { log += "win" }
    }

    private fun render(model: CoverModel, name: String? = null, heightPx: Int = 2673): CoverView {
        val view = CoverView(ApplicationProvider.getApplicationContext(), actions)
        view.show(model)
        view.measure(View.MeasureSpec.makeMeasureSpec(1233, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(heightPx, View.MeasureSpec.EXACTLY))
        view.layout(0, 0, 1233, heightPx)
        if (name != null) {
            val bitmap = Bitmap.createBitmap(1233, heightPx, Bitmap.Config.ARGB_8888)
            view.draw(Canvas(bitmap))
            Shots.save(name, bitmap)
        }
        return view
    }

    private fun model(card: Card, reason: CoverReason = CoverReason.Feed(Surface.SHORT_VIDEOS), app: TargetApp = TargetApp.INSTAGRAM) =
        CoverModel(app, reason, card, streak = 4, coveredToday = 11, motion = false)

    private fun View.texts(): List<String> = when (this) {
        is TextView -> listOf(text.toString())
        is android.view.ViewGroup -> (0 until childCount).flatMap { getChildAt(it).texts() }
        else -> emptyList()
    }

    private fun View.button(label: String): Button = when (this) {
        is Button -> takeIf { text.toString() == label }
        is android.view.ViewGroup -> (0 until childCount).firstNotNullOfOrNull { runCatching { getChildAt(it).button(label) }.getOrNull() }
        else -> null
    } ?: throw AssertionError("no button $label")

    @Test fun quoteOverReels() {
        val v = render(model(Card("b100", CardKind.QUOTE, "We suffer more often in imagination than in reality.", "Seneca")), "cover-1-quote-reels")
        val texts = v.texts()
        assertTrue(texts.contains("Reels covered"))
        assertTrue(texts.contains("— Seneca"))
        assertTrue(texts.contains("🔥 4-day streak · 11 today"))
        v.button("Close Instagram").performClick()
        v.button("5 more min").performClick()
        v.button("↻  Next").performClick()
        assertEquals(listOf("leave", "snooze", "next"), log)
    }

    @Test fun ownLineHasNoAuthor() {
        val v = render(model(Card("b12", CardKind.QUOTE, "POV: you opened this app on autopilot.", Cards.OWN_SOURCE), CoverReason.Feed(Surface.HOME_FEED), TargetApp.YOUTUBE), "cover-2-nudge-home")
        assertTrue(v.texts().contains("YouTube home feed covered"))
        assertTrue(v.texts().none { it.startsWith("— ") && it.length > 2 })
    }

    @Test fun challengeCountsAWinThenMovesOn() {
        val v = render(model(Card("h3", CardKind.CHALLENGE, "Do 10 squats. Yes, here. Yes, now.", "Move"), CoverReason.ScrollGuard(3), TargetApp.REDDIT), "cover-3-challenge-guard")
        assertTrue(v.texts().contains("3 minutes of non-stop scrolling"))
        v.button("Done  ✓").performClick()
        assertEquals(listOf("win"), log)
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(2))
        assertEquals(listOf("win", "next"), log)
    }

    @Test fun eyeBreakRunsTwentySeconds() {
        val v = render(model(Cards.EYES, app = TargetApp.YOUTUBE))
        v.button("Start 20 s").performClick()
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(5))
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(16))
        assertEquals(listOf("win"), log)
    }

    @Test fun breathingPicture() {
        val v = render(model(Cards.BREATHE, app = TargetApp.FACEBOOK))
        v.button("Start").performClick()
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(2))
        val bitmap = Bitmap.createBitmap(1233, 2673, Bitmap.Config.ARGB_8888)
        v.draw(Canvas(bitmap))
        Shots.save("cover-4-breathe", bitmap)
    }

    @Test fun leavesRoomForTheTabBar() {
        render(model(Card("b2", CardKind.QUOTE, "Nothing new is happening here. Something might be happening where you are.", Cards.OWN_SOURCE)), "cover-5-above-tabs", heightPx = 2400)
    }
}
