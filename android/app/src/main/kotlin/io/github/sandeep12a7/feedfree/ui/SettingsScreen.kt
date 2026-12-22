package io.github.sandeep12a7.feedfree.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import io.github.sandeep12a7.feedfree.core.CardKind
import io.github.sandeep12a7.feedfree.core.Schedule
import io.github.sandeep12a7.feedfree.core.Settings

class SettingsActions(
    val back: () -> Unit,
    val change: ((Settings) -> Settings) -> Unit,
    val pickTime: (current: String, onPicked: (String) -> Unit) -> Unit,
    val openPrivacy: () -> Unit,
    val reportProblem: () -> Unit,
    val openAccessibility: () -> Unit,
)

private val DAYS = listOf(1 to "Mon", 2 to "Tue", 3 to "Wed", 4 to "Thu", 5 to "Fri", 6 to "Sat", 7 to "Sun")

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(settings: Settings, version: String, actions: SettingsActions) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).safeDrawingPadding(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 8.dp, bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                TextButton(onClick = actions.back) { Text("← Back") }
                Text("Settings", style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(start = 4.dp))
            }
        }
        item {
            val s = settings.schedule
            Section("Schedule") {
                Check("Cover feeds only at certain times", s.enabled, switch = true) { on ->
                    actions.change { it.copy(schedule = it.schedule.copy(enabled = on)) }
                }
                if (s.enabled) {
                    Spacer(Modifier.height(14.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        DAYS.forEach { (day, label) ->
                            FilterChip(
                                selected = day in s.days,
                                onClick = {
                                    actions.change {
                                        val days = it.schedule.days
                                        it.copy(schedule = it.schedule.copy(days = if (day in days) days - day else days + day))
                                    }
                                },
                                label = { Text(label) },
                            )
                        }
                    }
                    Spacer(Modifier.height(14.dp))
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("From", style = MaterialTheme.typography.bodyLarge)
                        OutlinedButton(onClick = {
                            actions.pickTime(s.start) { t -> actions.change { it.copy(schedule = it.schedule.copy(start = t)) } }
                        }, shape = RoundedCornerShape(12.dp)) { Text(s.start) }
                        Text("to", style = MaterialTheme.typography.bodyLarge)
                        OutlinedButton(onClick = {
                            actions.pickTime(s.end) { t -> actions.change { it.copy(schedule = it.schedule.copy(end = t)) } }
                        }, shape = RoundedCornerShape(12.dp)) { Text(s.end) }
                    }
                    Spacer(Modifier.height(10.dp))
                    SmallNote(describe(s))
                }
            }
        }
        item {
            Section("Scroll guard") {
                Text(
                    "Step in after ${settings.scrollGuardMinutes} minute${if (settings.scrollGuardMinutes == 1) "" else "s"} of non-stop scrolling",
                    style = MaterialTheme.typography.bodyLarge,
                )
                Slider(
                    value = settings.scrollGuardMinutes.toFloat(),
                    onValueChange = { v -> actions.change { it.copy(scrollGuardMinutes = v.toInt()) } },
                    valueRange = 1f..15f,
                    steps = 13,
                    colors = SliderDefaults.colors(
                        activeTickColor = Color.Transparent,
                        inactiveTickColor = Color.Transparent,
                    ),
                )
                SmallNote("This catches feeds FeedFree doesn't cover directly, like search results, Explore or a busy subreddit. Switch it off per app on the home screen.")
            }
        }
        item {
            Section("On the card") {
                listOf(
                    CardKind.QUOTE to "Quotes",
                    CardKind.CHALLENGE to "Tiny challenges",
                    CardKind.BREATHE to "A one-minute breathing exercise",
                    CardKind.EYES to "A 20-second eye break",
                ).forEach { (kind, label) ->
                    Check(label, kind in settings.cardKinds) { on ->
                        actions.change {
                            val kinds = if (on) it.cardKinds + kind else it.cardKinds - kind
                            it.copy(cardKinds = kinds.ifEmpty { it.cardKinds })
                        }
                    }
                }
                Spacer(Modifier.height(4.dp))
                Check("Animated card", settings.motion, switch = true) { on -> actions.change { it.copy(motion = on) } }
            }
        }
        item {
            Section("Privacy") {
                Text(
                    "FeedFree collects no data. It has no internet access, no account, no ads and no tracking. Your settings and streak stay on this phone.",
                    style = MaterialTheme.typography.bodyLarge,
                )
                TextButton(onClick = actions.openPrivacy, contentPadding = PaddingValues(0.dp)) { Text("Read the privacy policy") }
            }
        }
        item {
            Section("Help") {
                TextButton(onClick = actions.reportProblem, contentPadding = PaddingValues(0.dp)) { Text("Report a problem") }
                TextButton(onClick = actions.openAccessibility, contentPadding = PaddingValues(0.dp)) { Text("Accessibility settings") }
                SmallNote("FeedFree for Android $version")
            }
        }
    }
}

/** "Covered on Mon–Fri, 09:00 to 18:00." */
fun describe(s: Schedule): String {
    if (s.days.isEmpty()) return "Pick at least one day, or feeds are never covered."
    val names = DAYS.filter { it.first in s.days }.joinToString(", ") { it.second }
    val days = when (s.days.toSet()) {
        (1..7).toSet() -> "every day"
        (1..5).toSet() -> "on weekdays"
        setOf(6, 7) -> "at weekends"
        else -> "on $names"
    }
    return when {
        s.start == s.end -> "Feeds are covered all day $days."
        s.end < s.start -> "Feeds are covered $days from ${s.start}, through the night to ${s.end}."
        else -> "Feeds are covered $days, ${s.start} to ${s.end}, and show the rest of the time."
    }
}

@Composable
private fun Check(label: String, checked: Boolean, switch: Boolean = false, onChange: (Boolean) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .toggleable(value = checked, onValueChange = onChange, role = if (switch) Role.Switch else Role.Checkbox)
            .padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f).padding(end = 12.dp))
        if (switch) Switch(checked = checked, onCheckedChange = null) else Checkbox(checked = checked, onCheckedChange = null)
    }
}
