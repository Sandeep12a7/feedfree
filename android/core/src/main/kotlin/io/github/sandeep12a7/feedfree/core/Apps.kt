package io.github.sandeep12a7.feedfree.core

/**
 * The apps FeedFree watches. [shortVideoName] is what each app calls its
 * endless short-video feed, or null when FeedFree has no rule for one there.
 */
enum class TargetApp(
    val id: String,
    val title: String,
    val packageName: String,
    val shortVideoName: String?,
) {
    YOUTUBE("youtube", "YouTube", "com.google.android.youtube", "Shorts"),
    INSTAGRAM("instagram", "Instagram", "com.instagram.android", "Reels"),
    X("x", "X", "com.twitter.android", null),
    REDDIT("reddit", "Reddit", "com.reddit.frontpage", null),
    LINKEDIN("linkedin", "LinkedIn", "com.linkedin.android", null),
    FACEBOOK("facebook", "Facebook", "com.facebook.katana", "Reels");

    companion object {
        fun fromPackage(packageName: CharSequence?): TargetApp? =
            entries.firstOrNull { it.packageName.contentEquals(packageName) }

        fun fromId(id: String): TargetApp? = entries.firstOrNull { it.id == id }

        val packageNames: Set<String> = entries.map { it.packageName }.toSet()
    }
}
