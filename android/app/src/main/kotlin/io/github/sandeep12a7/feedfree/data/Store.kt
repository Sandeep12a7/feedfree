package io.github.sandeep12a7.feedfree.data

import android.content.Context
import io.github.sandeep12a7.feedfree.core.CardLibrary
import io.github.sandeep12a7.feedfree.core.Policy
import io.github.sandeep12a7.feedfree.core.Settings
import io.github.sandeep12a7.feedfree.core.Stats
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.time.LocalDate

/**
 * Settings, today's numbers and recently shown cards, kept in one
 * SharedPreferences file on the phone. Nothing is synced or sent anywhere.
 * The app screens and the accessibility service share this one instance.
 */
class Store(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("feedfree", Context.MODE_PRIVATE)
    private val lock = Any()

    private val _settings = MutableStateFlow(Settings.fromJson(prefs.getString(KEY_SETTINGS, null)))
    val settings: StateFlow<Settings> = _settings.asStateFlow()

    private val _stats = MutableStateFlow(Stats.fromJson(prefs.getString(KEY_STATS, null)))
    val stats: StateFlow<Stats> = _stats.asStateFlow()

    val library: CardLibrary by lazy {
        context.applicationContext.assets.open("cards.json").bufferedReader().use { CardLibrary.fromJson(it.readText()) }
    }

    /** Changes run one at a time, so a change from the card and one from the app can't overwrite each other. */
    fun updateSettings(change: (Settings) -> Settings) {
        synchronized(lock) {
            val next = change(Policy.tidy(_settings.value, System.currentTimeMillis())).normalized()
            prefs.edit().putString(KEY_SETTINGS, next.toJson()).apply()
            _settings.value = next
        }
    }

    fun updateStats(change: (Stats) -> Stats) {
        synchronized(lock) {
            val next = change(_stats.value)
            prefs.edit().putString(KEY_STATS, next.toJson()).apply()
            _stats.value = next
        }
    }

    fun addCovered() = updateStats { it.addCovered(LocalDate.now()) }

    fun addWin() = updateStats { it.addWin(LocalDate.now()) }

    /** Keys of the last cards shown, so they don't repeat too soon. */
    var recentCards: List<String>
        get() = prefs.getString(KEY_RECENT, "")!!.split(',').filter { it.isNotEmpty() }
        set(value) = prefs.edit().putString(KEY_RECENT, value.take(RECENT_MAX).joinToString(",")).apply()

    companion object {
        private const val KEY_SETTINGS = "settings"
        private const val KEY_STATS = "stats"
        private const val KEY_RECENT = "recentCards"
        const val RECENT_MAX = 40
    }
}
