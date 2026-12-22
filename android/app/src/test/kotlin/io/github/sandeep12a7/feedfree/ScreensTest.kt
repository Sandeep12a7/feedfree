package io.github.sandeep12a7.feedfree

import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.activity.ComponentActivity
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.sandeep12a7.feedfree.core.AppSettings
import io.github.sandeep12a7.feedfree.core.Policy
import io.github.sandeep12a7.feedfree.core.Schedule
import io.github.sandeep12a7.feedfree.core.Settings
import io.github.sandeep12a7.feedfree.core.Stats
import io.github.sandeep12a7.feedfree.core.TargetApp
import io.github.sandeep12a7.feedfree.ui.FeedFreeTheme
import io.github.sandeep12a7.feedfree.ui.HomeActions
import io.github.sandeep12a7.feedfree.ui.HomeScreen
import io.github.sandeep12a7.feedfree.ui.HomeState
import io.github.sandeep12a7.feedfree.ui.OnboardingScreen
import io.github.sandeep12a7.feedfree.ui.SettingsActions
import io.github.sandeep12a7.feedfree.ui.SettingsScreen
import io.github.sandeep12a7.feedfree.ui.describe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import java.time.LocalDate
import java.time.LocalDateTime

@RunWith(AndroidJUnit4::class)
@Config(sdk = [35], qualifiers = "w411dp-h891dp-xxhdpi")
class ScreensTest {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()

    private val local = LocalDateTime.of(2026, 12, 22, 19, 10)
    private val now = 1_800_000_000_000L
    private val stats = (0..6).fold(Stats()) { s, back ->
        var t = s
        repeat(listOf(4, 9, 2, 12, 6, 15, 8)[back]) { t = t.addCovered(LocalDate.of(2026, 12, 16 + back)) }
        t.addWin(LocalDate.of(2026, 12, 16 + back))
    }

    private fun home(settings: Settings = Settings(onboarded = true), serviceOn: Boolean = true, dark: Boolean = false, log: MutableList<String> = mutableListOf()) {
        compose.setContent {
            FeedFreeTheme(dark = dark) {
                HomeScreen(
                    HomeState(settings, stats, serviceOn, TargetApp.entries.toSet() - TargetApp.LINKEDIN, now, local),
                    HomeActions(
                        setEnabled = { log += "enabled=$it" },
                        pause = { log += "pause=$it" },
                        resume = { log += "resume" },
                        changeApp = { app, change -> log += "${app.id}:${change(AppSettings())}" },
                        turnOnService = { log += "service" },
                        openSettings = { log += "settings" },
                    ),
                )
            }
        }
    }

    // Draws the whole window into a bitmap. captureToImage waits for a frame that
    // Robolectric never sends, so the window is drawn by hand instead.
    private fun shot(name: String) {
        compose.waitForIdle()
        val view = compose.activity.window.decorView
        val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        compose.runOnUiThread { view.draw(Canvas(bitmap)) }
        Shots.save(name, bitmap)
    }

    @Test fun onboardingExplainsTheAccessibilityPermission() {
        var agreed = false
        compose.setContent { FeedFreeTheme { OnboardingScreen(onAgree = { agreed = true }, onLater = {}, onRestricted = {}) } }
        compose.onNodeWithText("Break the scroll.").assertIsDisplayed()
        shot("1-onboarding")
        compose.onNodeWithText("Agree and turn on").performClick()
        assertTrue(agreed)
    }

    @Test fun homeWhenEverythingIsOn() {
        val log = mutableListOf<String>()
        home(log = log)
        compose.onNodeWithText("Feeds are covered").assertIsDisplayed()
        compose.onNodeWithText("🔥 7").assertIsDisplayed()
        shot("2-home")
        compose.onNodeWithText("15 min").performClick()
        compose.onNodeWithText("Settings").performClick()
        assertEquals(listOf("pause=15", "settings"), log)
    }

    @Test fun homeDark() {
        home(dark = true)
        shot("3-home-dark")
    }

    @Test fun homePausedShowsTheCountdown() {
        home(Policy.pauseFor(Settings(onboarded = true), 15, now - 5_000))
        compose.onNodeWithText("Feeds are showing").assertIsDisplayed()
        compose.onNodeWithText("They're covered again in 14:55.").assertIsDisplayed()
        shot("4-home-paused")
    }

    @Test fun homeAsksToTurnOnTheService() {
        val log = mutableListOf<String>()
        home(serviceOn = false, log = log)
        compose.onNodeWithText("FeedFree can't see your apps yet").assertIsDisplayed()
        shot("5-home-service-off")
        compose.onNodeWithText("Open Accessibility").performClick()
        assertEquals(listOf("service"), log)
    }

    @Test fun settingsWithASchedule() {
        val settings = Settings(onboarded = true, schedule = Schedule(true, listOf(1, 2, 3, 4, 5), "09:00", "18:00"))
        compose.setContent {
            FeedFreeTheme {
                SettingsScreen(settings, "1.0.0", SettingsActions({}, {}, { _, _ -> }, {}, {}, {}))
            }
        }
        compose.onNodeWithText("Feeds are covered on weekdays, 09:00 to 18:00, and show the rest of the time.").assertIsDisplayed()
        shot("6-settings")
    }

    @Test fun scheduleSentences() {
        assertEquals("Feeds are covered all day every day.", describe(Schedule(true, (1..7).toList(), "00:00", "00:00")))
        assertEquals(
            "Feeds are covered on Fri, Sat from 22:00, through the night to 06:00.",
            describe(Schedule(true, listOf(5, 6), "22:00", "06:00")),
        )
        assertEquals(
            "Feeds are covered at weekends, 10:00 to 20:00, and show the rest of the time.",
            describe(Schedule(true, listOf(7, 6), "10:00", "20:00")),
        )
        assertEquals("Pick at least one day, or feeds are never covered.", describe(Schedule(true, emptyList())))
    }
}
