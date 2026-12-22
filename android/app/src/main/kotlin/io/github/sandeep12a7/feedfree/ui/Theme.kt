package io.github.sandeep12a7.feedfree.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/** The website's colours: warm paper, burnt orange. */
object Brand {
    val Orange = Color(0xFFC2410C)
    val OrangeBright = Color(0xFFF97316)
    val Plum = Color(0xFF7C3AED)
    val Pink = Color(0xFFDB2777)
}

private val Light = lightColorScheme(
    primary = Brand.Orange,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFFFE4D2),
    onPrimaryContainer = Color(0xFF5A1A02),
    secondaryContainer = Color(0xFFFFEDE0),
    onSecondaryContainer = Color(0xFF5A1A02),
    background = Color(0xFFFFF8F1),
    onBackground = Color(0xFF1C1714),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF1C1714),
    surfaceVariant = Color(0xFFF6EBE2),
    onSurfaceVariant = Color(0xFF5E544D),
    outline = Color(0xFFD9C8BB),
    outlineVariant = Color(0xFFEADBD0),
    error = Color(0xFFB42318),
    errorContainer = Color(0xFFFEE4E2),
    onErrorContainer = Color(0xFF7A271A),
)

private val Dark = darkColorScheme(
    primary = Color(0xFFFF8A4C),
    onPrimary = Color(0xFF3A1000),
    primaryContainer = Color(0xFF5A2208),
    onPrimaryContainer = Color(0xFFFFDCC8),
    secondaryContainer = Color(0xFF3B2A20),
    onSecondaryContainer = Color(0xFFFFDCC8),
    background = Color(0xFF14110F),
    onBackground = Color(0xFFF1E6DE),
    surface = Color(0xFF1E1A17),
    onSurface = Color(0xFFF1E6DE),
    surfaceVariant = Color(0xFF2A241F),
    onSurfaceVariant = Color(0xFFCDBFB4),
    outline = Color(0xFF4A4039),
    outlineVariant = Color(0xFF3A322C),
    error = Color(0xFFFF8A80),
    errorContainer = Color(0xFF5C1D17),
    onErrorContainer = Color(0xFFFFDAD5),
)

private val type = Typography(
    displaySmall = TextStyle(fontSize = 34.sp, lineHeight = 40.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = (-0.5).sp),
    headlineSmall = TextStyle(fontSize = 24.sp, lineHeight = 30.sp, fontWeight = FontWeight.Bold),
    titleLarge = TextStyle(fontSize = 20.sp, lineHeight = 26.sp, fontWeight = FontWeight.Bold),
    titleMedium = TextStyle(fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 23.sp),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontSize = 15.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
    labelMedium = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.8.sp),
)

@Composable
fun FeedFreeTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val scheme = if (dark) Dark else Light
    MaterialTheme(colorScheme = scheme, typography = type) {
        // Text outside a Surface takes this colour, so it stays readable in dark mode.
        CompositionLocalProvider(LocalContentColor provides scheme.onBackground, content = content)
    }
}
