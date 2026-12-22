package io.github.sandeep12a7.feedfree.core

import kotlinx.serialization.Serializable
import kotlin.random.Random

/** What can appear where the feed was. */
@Serializable
enum class CardKind { QUOTE, CHALLENGE, BREATHE, EYES }

data class Card(val key: String, val kind: CardKind, val text: String, val source: String)

@Serializable
data class QuoteEntry(val id: Int, val category: String, val text: String, val source: String)

@Serializable
data class ChallengeEntry(val id: Int, val text: String, val source: String)

/** The built-in quotes and challenges, from assets/cards.json. */
@Serializable
data class CardLibrary(val quotes: List<QuoteEntry> = emptyList(), val challenges: List<ChallengeEntry> = emptyList()) {
    companion object {
        fun fromJson(text: String): CardLibrary = Settings.JSON.decodeFromString(serializer(), text)
    }
}

object Cards {
    /** FeedFree's own lines, credited to nobody. */
    const val OWN_SOURCE = "FeedFree"

    val BREATHE = Card("breathe", CardKind.BREATHE, "Breathe with the circle.", "4 rounds · about a minute")
    val EYES = Card("eyes", CardKind.EYES, "Look at something far away for 20 seconds.", "20-20-20 eye break")
    val FALLBACK = Card("fallback", CardKind.QUOTE, "The feed is gone. What did you come here to do?", OWN_SOURCE)

    /** How often each kind comes up, relative to the others. */
    private val WEIGHTS = mapOf(CardKind.QUOTE to 6, CardKind.CHALLENGE to 3, CardKind.BREATHE to 1, CardKind.EYES to 1)
    private const val FAVORITE_CHANCE = 0.3

    fun buildDeck(kinds: Set<CardKind>, library: CardLibrary): List<Card> = buildList {
        if (CardKind.QUOTE in kinds) library.quotes.forEach { add(Card("b${it.id}", CardKind.QUOTE, it.text, it.source)) }
        if (CardKind.CHALLENGE in kinds) library.challenges.forEach { add(Card("h${it.id}", CardKind.CHALLENGE, it.text, it.source)) }
        if (CardKind.BREATHE in kinds) add(BREATHE)
        if (CardKind.EYES in kinds) add(EYES)
    }

    /**
     * A random card: a kind by weight, then a card of that kind that isn't on
     * screen and wasn't shown lately while there's a choice. Hearted quotes come
     * up more often.
     */
    fun pick(
        deck: List<Card>,
        recent: List<String> = emptyList(),
        favorites: Collection<String> = emptyList(),
        exceptKey: String? = null,
        random: Random = Random.Default,
    ): Card? {
        if (deck.isEmpty()) return null
        val kinds = deck.map { it.kind }.distinct()
        val total = kinds.sumOf { WEIGHTS[it] ?: 1 }
        var roll = random.nextDouble() * total
        var kind = kinds.last()
        for (k in kinds) {
            roll -= WEIGHTS[k] ?: 1
            if (roll < 0) {
                kind = k
                break
            }
        }
        val ofKind = deck.filter { it.kind == kind }
        val fresh = ofKind.filter { it.key != exceptKey && it.key !in recent }
        val notCurrent = ofKind.filter { it.key != exceptKey }
        var pool = fresh.ifEmpty { notCurrent.ifEmpty { ofKind } }
        val faves = pool.filter { it.key in favorites }
        if (faves.isNotEmpty() && random.nextDouble() < FAVORITE_CHANCE) pool = faves
        return pool[random.nextInt(pool.size)]
    }

    fun isOwnLine(card: Card): Boolean = card.kind == CardKind.QUOTE && card.source == OWN_SOURCE
}
