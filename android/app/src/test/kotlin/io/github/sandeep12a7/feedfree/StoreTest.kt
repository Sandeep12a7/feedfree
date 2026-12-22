package io.github.sandeep12a7.feedfree

import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.sandeep12a7.feedfree.core.TargetApp
import io.github.sandeep12a7.feedfree.data.Store
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import java.time.LocalDate

@RunWith(AndroidJUnit4::class)
@Config(sdk = [35])
class StoreTest {
    private val context = ApplicationProvider.getApplicationContext<android.content.Context>()

    @Test fun settingsAndStatsSurviveARestart() {
        val store = Store(context)
        store.updateSettings { it.withApp(TargetApp.X) { a -> a.copy(homeFeed = false) }.copy(onboarded = true) }
        store.addCovered()
        store.addWin()
        store.recentCards = listOf("b1", "h2")

        val again = Store(context)
        assertFalse(again.settings.value.app(TargetApp.X).homeFeed)
        assertTrue(again.settings.value.onboarded)
        assertEquals(1, again.stats.value.coveredToday(LocalDate.now()))
        assertEquals(1, again.stats.value.currentStreak(LocalDate.now()))
        assertEquals(listOf("b1", "h2"), again.recentCards)
    }

    @Test fun theBuiltInLibraryLoads() {
        val library = Store(context).library
        assertTrue(library.quotes.size > 100)
        assertTrue(library.challenges.size >= 25)
    }
}
