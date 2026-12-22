package io.github.sandeep12a7.feedfree.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.foundation.selection.toggleable
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import io.github.sandeep12a7.feedfree.core.AppSettings
import io.github.sandeep12a7.feedfree.core.Policy
import io.github.sandeep12a7.feedfree.core.Settings
import io.github.sandeep12a7.feedfree.core.Stats
import io.github.sandeep12a7.feedfree.core.TargetApp
import java.time.LocalDate
import java.time.LocalDateTime

/** Everything the home screen shows, so it can be drawn from tests too. */
data class HomeState(
    val settings: Settings,
    val stats: Stats,
    val serviceOn: Boolean,
    val installed: Set<TargetApp>,
    val now: Long,
    val local: LocalDateTime,
) {
    val today: LocalDate get() = local.toLocalDate()
    val paused: Boolean get() = Policy.isPaused(settings, now)
}

class HomeActions(
    val setEnabled: (Boolean) -> Unit,
    val pause: (Int) -> Unit,
    val resume: () -> Unit,
    val changeApp: (TargetApp, (AppSettings) -> AppSettings) -> Unit,
    val turnOnService: () -> Unit,
    val openSettings: () -> Unit,
)

@Composable
fun HomeScreen(state: HomeState, actions: HomeActions) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).safeDrawingPadding(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Mark(34.dp)
                Spacer(Modifier.width(12.dp))
                Text("FeedFree", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                TextButton(onClick = actions.openSettings) { Text("Settings") }
            }
        }
        item { StatusHero(state, actions) }
        if (!state.serviceOn) item { ServiceOff(actions.turnOnService) }
        item { Today(state) }
        item { PauseSection(state, actions) }
        item {
            Text(
                "APPS",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(start = 4.dp, top = 4.dp),
            )
        }
        TargetApp.entries.forEach { app -> item(key = app.id) { AppCard(app, state, actions) } }
        item {
            Text(
                "FeedFree works on your phone only. It never reads your posts or messages, and it sends nothing anywhere.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(horizontal = 4.dp, vertical = 8.dp),
            )
        }
    }
}

@Composable
private fun StatusHero(state: HomeState, actions: HomeActions) {
    val s = state.settings
    val (title, detail) = when {
        !s.enabled -> "FeedFree is off" to "Feeds show in every app."
        state.paused -> "Feeds are showing" to "They're covered again in ${Policy.formatRemaining(s.pausedUntil - state.now)}."
        !Policy.inSchedule(s.schedule, state.local) -> "Outside your hours" to "Feeds show until your schedule starts."
        !state.serviceOn -> "Almost ready" to "Turn FeedFree on in Accessibility to start covering feeds."
        else -> "Feeds are covered" to "Reels, Shorts and home feeds get a card instead."
    }
    val on = s.enabled && !state.paused
    val gradient = if (on) {
        Brush.linearGradient(listOf(Brand.Orange, Brand.Pink, Brand.Plum))
    } else {
        Brush.linearGradient(listOf(Color(0xFF57534E), Color(0xFF44403C)))
    }
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(28.dp)).background(gradient).padding(24.dp)) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    title,
                    style = MaterialTheme.typography.headlineSmall,
                    color = Color.White,
                    modifier = Modifier.weight(1f),
                )
                Switch(
                    checked = s.enabled,
                    onCheckedChange = actions.setEnabled,
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = Brand.Orange,
                        checkedTrackColor = Color.White,
                        uncheckedThumbColor = Color.White,
                        uncheckedTrackColor = Color.White.copy(alpha = 0.25f),
                        uncheckedBorderColor = Color.White.copy(alpha = 0.6f),
                    ),
                )
            }
            Spacer(Modifier.height(6.dp))
            Text(detail, style = MaterialTheme.typography.bodyLarge, color = Color.White.copy(alpha = 0.9f))
        }
    }
}

@Composable
private fun ServiceOff(turnOn: () -> Unit) {
    Box(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(MaterialTheme.colorScheme.errorContainer).padding(20.dp),
    ) {
        Column {
            Text(
                "FeedFree can't see your apps yet",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onErrorContainer,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                "Open Accessibility, tap FeedFree under Downloaded apps, and switch it on.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onErrorContainer,
            )
            Spacer(Modifier.height(14.dp))
            Button(onClick = turnOn, shape = RoundedCornerShape(14.dp)) { Text("Open Accessibility") }
        }
    }
}

@Composable
private fun Today(state: HomeState) {
    Section("Today") {
        Row(Modifier.fillMaxWidth()) {
            Number(state.stats.coveredToday(state.today).toString(), "feeds dodged", Modifier.weight(1f))
            state.stats.winsToday(state.today).let { wins -> Number(wins.toString(), if (wins == 1) "win" else "wins", Modifier.weight(1f)) }
            val streak = state.stats.currentStreak(state.today)
            Number(if (streak > 0) "🔥 $streak" else "0", "day streak", Modifier.weight(1f))
        }
        Spacer(Modifier.height(18.dp))
        WeekBars(state.stats.week(state.today))
    }
}

@Composable
private fun Number(value: String, label: String, modifier: Modifier) {
    Column(modifier) {
        Text(value, style = MaterialTheme.typography.headlineSmall, color = MaterialTheme.colorScheme.onSurface)
        Text(label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun PauseSection(state: HomeState, actions: HomeActions) {
    Section("Need a look?") {
        if (state.paused) {
            Text(
                "Feeds show for ${Policy.formatRemaining(state.settings.pausedUntil - state.now)} more, then they're covered again on their own.",
                style = MaterialTheme.typography.bodyLarge,
            )
            Spacer(Modifier.height(14.dp))
            Button(onClick = actions.resume, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(14.dp)) {
                Text("Cover feeds now")
            }
        } else {
            Text("Show feeds for a while. They're covered again on their own.", style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                listOf(5 to "5 min", 15 to "15 min", 60 to "1 hour").forEach { (minutes, label) ->
                    OutlinedButton(
                        onClick = { actions.pause(minutes) },
                        enabled = state.settings.enabled,
                        modifier = Modifier.weight(1f).height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        contentPadding = PaddingValues(0.dp),
                    ) { Text(label) }
                }
            }
        }
    }
}

@Composable
private fun AppCard(app: TargetApp, state: HomeState, actions: HomeActions) {
    val a = state.settings.app(app)
    val installed = app in state.installed
    Section {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(app.title, style = MaterialTheme.typography.titleMedium)
                Text(
                    when {
                        !installed -> "Not installed on this phone"
                        !a.enabled -> "Feeds show as usual"
                        else -> listOfNotNull(
                            app.shortVideoName?.takeIf { a.shortVideos },
                            "home feed".takeIf { a.homeFeed },
                            "scroll guard".takeIf { a.scrollGuard },
                        ).joinToString(", ").replaceFirstChar { it.uppercase() }.ifEmpty { "Nothing covered" }
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Switch(
                checked = a.enabled,
                onCheckedChange = { on -> actions.changeApp(app) { it.copy(enabled = on) } },
                enabled = state.settings.enabled,
            )
        }
        AnimatedVisibility(visible = a.enabled && state.settings.enabled) {
            Column {
                Spacer(Modifier.height(12.dp))
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                app.shortVideoName?.let { name ->
                    Toggle("Cover $name", a.shortVideos) { on -> actions.changeApp(app) { it.copy(shortVideos = on) } }
                }
                Toggle("Cover the home feed", a.homeFeed) { on -> actions.changeApp(app) { it.copy(homeFeed = on) } }
                Toggle(
                    "Step in after ${state.settings.scrollGuardMinutes} min of non-stop scrolling",
                    a.scrollGuard,
                ) { on -> actions.changeApp(app) { it.copy(scrollGuard = on) } }
            }
        }
    }
}

@Composable
private fun Toggle(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .toggleable(value = checked, onValueChange = onChange, role = Role.Switch)
            .padding(top = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f).padding(end = 12.dp))
        Switch(checked = checked, onCheckedChange = null)
    }
}

@Composable
fun SmallNote(text: String) {
    Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.Normal)
}
