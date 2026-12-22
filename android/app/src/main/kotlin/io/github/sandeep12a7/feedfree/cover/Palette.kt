package io.github.sandeep12a7.feedfree.cover

import io.github.sandeep12a7.feedfree.core.CardKind

/** The same colours as the extension's card, by kind. */
object Palette {
    fun of(kind: CardKind): IntArray = when (kind) {
        CardKind.QUOTE -> intArrayOf(0xFF7C3AED.toInt(), 0xFFDB2777.toInt(), 0xFFF97316.toInt())
        CardKind.CHALLENGE -> intArrayOf(0xFF047857.toInt(), 0xFF0D9488.toInt(), 0xFF65A30D.toInt())
        CardKind.BREATHE -> intArrayOf(0xFF1D4ED8.toInt(), 0xFF0891B2.toInt(), 0xFF7C3AED.toInt())
        CardKind.EYES -> intArrayOf(0xFF15803D.toInt(), 0xFFCA8A04.toInt(), 0xFF0369A1.toInt())
    }

    fun tag(kind: CardKind, ownLine: Boolean): String = when (kind) {
        CardKind.QUOTE -> if (ownLine) "💬  NUDGE" else "✦  QUOTE"
        CardKind.CHALLENGE -> "⚡  CHALLENGE"
        CardKind.BREATHE -> "🫧  BREATHE"
        CardKind.EYES -> "👀  EYE BREAK"
    }

    val CHEERS = listOf(
        "Let's go! That's a win.",
        "W. Absolute W.",
        "Your future self is cheering.",
        "Main character move.",
        "Streak secured. Keep going.",
        "Look at you, doing things.",
    )
}
