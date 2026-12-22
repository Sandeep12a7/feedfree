package io.github.sandeep12a7.feedfree.core

import java.io.File
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class CardsTest {
    // The real library the app ships
    private val library = CardLibrary.fromJson(File("../app/src/main/assets/cards.json").readText())
    private val deck = Cards.buildDeck(CardKind.entries.toSet(), library)

    @Test fun libraryIsCompleteAndUnique() {
        assertTrue(library.quotes.size >= 100, "100+ quotes")
        assertTrue(library.challenges.size >= 20)
        assertEquals(deck.size, deck.map { it.key }.toSet().size, "unique keys")
        assertTrue(deck.all { it.text.isNotBlank() && it.source.isNotBlank() })
        assertTrue(library.quotes.none { "tab" in it.text.lowercase().split(Regex("\\W+")) }, "no browser words on a phone")
    }

    @Test fun deckFollowsChosenKinds() {
        val challenges = Cards.buildDeck(setOf(CardKind.CHALLENGE), library)
        assertTrue(challenges.all { it.kind == CardKind.CHALLENGE } && challenges.isNotEmpty())
        assertEquals(listOf(Cards.BREATHE), Cards.buildDeck(setOf(CardKind.BREATHE), library))
    }

    @Test fun neverRepeatsTheCardOnScreen() {
        val random = Random(7)
        var current = Cards.pick(deck, random = random)!!
        repeat(500) {
            val next = Cards.pick(deck, exceptKey = current.key, random = random)
            assertNotNull(next)
            if (deck.count { it.kind == next.kind } > 1) assertNotEquals(current.key, next.key)
            current = next
        }
    }

    @Test fun avoidsRecentCardsWhileItCan() {
        val two = listOf(Card("b1", CardKind.QUOTE, "a", "x"), Card("b2", CardKind.QUOTE, "b", "x"))
        repeat(50) { assertEquals("b2", Cards.pick(two, recent = listOf("b1"), random = Random(it))!!.key) }
        assertNotNull(Cards.pick(two, recent = listOf("b1", "b2"), random = Random(1)), "falls back when all are recent")
    }

    @Test fun quotesComeUpMostOften() {
        val random = Random(42)
        val counts = (1..6000).map { Cards.pick(deck, random = random)!!.kind }.groupingBy { it }.eachCount()
        assertTrue(counts.getValue(CardKind.QUOTE) > counts.getValue(CardKind.CHALLENGE))
        assertTrue(counts.getValue(CardKind.CHALLENGE) > counts.getValue(CardKind.BREATHE))
    }

    @Test fun ownLinesAreCreditedToFeedFree() {
        assertTrue(deck.any { Cards.isOwnLine(it) })
        assertTrue(deck.filter { it.kind == CardKind.QUOTE && it.source != Cards.OWN_SOURCE }.none { Cards.isOwnLine(it) })
    }
}
