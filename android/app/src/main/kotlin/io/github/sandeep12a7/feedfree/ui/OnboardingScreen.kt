package io.github.sandeep12a7.feedfree.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/**
 * First run. Says plainly what the accessibility permission lets FeedFree do
 * and what it never does, before sending the person to turn it on (Google
 * Play asks for this disclosure, and it's the honest thing to do anyway).
 */
@Composable
fun OnboardingScreen(onAgree: () -> Unit, onLater: () -> Unit, onRestricted: () -> Unit) {
    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .safeDrawingPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 20.dp),
    ) {
        Box(
            Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(32.dp))
                .background(Brush.linearGradient(listOf(Brand.Orange, Brand.Pink, Brand.Plum)))
                .padding(28.dp),
        ) {
            Column {
                Mark(52.dp, background = Color.White.copy(alpha = 0.18f))
                Spacer(Modifier.height(22.dp))
                Text("Break the scroll.", style = MaterialTheme.typography.displaySmall, color = Color.White)
                Spacer(Modifier.height(10.dp))
                Text(
                    "FeedFree covers Reels, Shorts and endless home feeds with a quote or a tiny challenge. Messages, search and everything you open on purpose keep working.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = Color.White.copy(alpha = 0.92f),
                )
            }
        }
        Spacer(Modifier.height(24.dp))
        Point("📱", "Works in YouTube, Instagram, X, Reddit, LinkedIn and Facebook")
        Point("⏸️", "Need a look? Show feeds for 5, 15 or 60 minutes")
        Point("🔥", "Dodge a feed, finish a challenge, build a daily streak")
        Spacer(Modifier.height(20.dp))
        Section("How FeedFree uses Accessibility") {
            Text(
                "To know when a feed is on screen, FeedFree uses Android's Accessibility service.",
                style = MaterialTheme.typography.bodyLarge,
            )
            Spacer(Modifier.height(10.dp))
            Bullet("It looks only at the layout of the six apps above: the names of their screens and which tab is selected.")
            Bullet("It never reads your posts, messages, comments or anything you type.")
            Bullet("Nothing is collected, stored off your phone or sent anywhere. FeedFree has no internet access.")
            Bullet("It uses the permission only to cover feeds, and you can switch it off any time in Accessibility.")
        }
        Spacer(Modifier.height(24.dp))
        Button(
            onClick = onAgree,
            modifier = Modifier.fillMaxWidth().height(56.dp),
            shape = RoundedCornerShape(16.dp),
        ) { Text("Agree and turn on") }
        Spacer(Modifier.height(4.dp))
        TextButton(onClick = onLater, modifier = Modifier.fillMaxWidth()) { Text("Not now") }
        Spacer(Modifier.height(16.dp))
        Text(
            "Installed from a file? If Android says the setting is restricted, open App info, tap ⋮, choose Allow restricted settings, then try again.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        TextButton(onClick = onRestricted) { Text("Open App info") }
    }
}

@Composable
private fun Point(icon: String, text: String) {
    Row(Modifier.padding(vertical = 7.dp), horizontalArrangement = Arrangement.Start) {
        Text(icon, style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.width(14.dp))
        Text(text, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
    }
}

@Composable
private fun Bullet(text: String) {
    Row(Modifier.padding(vertical = 4.dp)) {
        Text("•", style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.primary)
        Spacer(Modifier.width(10.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
