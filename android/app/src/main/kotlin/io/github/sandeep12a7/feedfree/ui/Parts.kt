package io.github.sandeep12a7.feedfree.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import io.github.sandeep12a7.feedfree.core.DayBar

/** The three-bar FeedFree mark. */
@Composable
fun Mark(size: Dp = 32.dp, background: Color = Brand.Orange, bars: Color = Color.White) {
    Canvas(Modifier.size(size)) {
        val r = this.size.width * 0.24f
        drawRoundRect(background, cornerRadius = CornerRadius(r, r))
        val unit = this.size.width / 108f
        val h = 8 * unit
        listOf(36f to 1f, 26f to 0.82f, 14f to 0.55f).forEachIndexed { i, (w, a) ->
            drawRoundRect(
                bars.copy(alpha = a),
                topLeft = Offset(36 * unit, (38 + i * 12) * unit),
                size = Size(w * unit, h),
                cornerRadius = CornerRadius(h / 2, h / 2),
            )
        }
    }
}

@Composable
fun Section(title: String? = null, modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(Modifier.padding(20.dp)) {
            if (title != null) {
                Text(title.uppercase(), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(12.dp))
            }
            content()
        }
    }
}

/** The last 7 days as bars, today's in orange. */
@Composable
fun WeekBars(days: List<DayBar>, modifier: Modifier = Modifier) {
    val max = (days.maxOfOrNull { it.count } ?: 0).coerceAtLeast(1)
    val track = MaterialTheme.colorScheme.surfaceVariant
    val past = MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)
    val today = MaterialTheme.colorScheme.primary
    val description = "Feeds dodged, last 7 days: " + days.joinToString { it.count.toString() }
    Row(
        modifier.fillMaxWidth().semantics { contentDescription = description },
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        days.forEach { day ->
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                Canvas(Modifier.fillMaxWidth().height(56.dp)) {
                    val corner = CornerRadius(6.dp.toPx(), 6.dp.toPx())
                    drawRoundRect(track, cornerRadius = corner)
                    val h = this.size.height * day.count / max
                    if (h > 0) {
                        drawRoundRect(
                            if (day.isToday) today else past,
                            topLeft = Offset(0f, this.size.height - h),
                            size = Size(this.size.width, h),
                            cornerRadius = corner,
                        )
                    }
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    day.letter,
                    style = MaterialTheme.typography.labelMedium,
                    color = if (day.isToday) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    fontWeight = if (day.isToday) FontWeight.ExtraBold else FontWeight.Medium,
                )
            }
        }
    }
}
