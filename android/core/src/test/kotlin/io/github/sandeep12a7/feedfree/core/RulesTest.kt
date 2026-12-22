package io.github.sandeep12a7.feedfree.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class RulesTest {
    private fun snap(app: TargetApp, ids: Set<String> = emptySet(), selectedIds: Set<String> = emptySet(), tabs: List<String> = emptyList()) =
        ScreenSnapshot(app.packageName, ids, selectedIds, tabs)

    @Test fun youtubeShortsByPlayerId() {
        assertEquals(Surface.SHORT_VIDEOS, FeedRules.detect(snap(TargetApp.YOUTUBE, ids = setOf("reel_recycler", "pivot_bar"))))
    }

    @Test fun youtubeHomeNeedsTheTabBarAndTheHomeTab() {
        assertEquals(Surface.HOME_FEED, FeedRules.detect(snap(TargetApp.YOUTUBE, ids = setOf("pivot_bar"), tabs = listOf("Home"))))
        assertNull(FeedRules.detect(snap(TargetApp.YOUTUBE, tabs = listOf("Home"))), "no tab bar: a full-screen video, not the feed")
        assertNull(FeedRules.detect(snap(TargetApp.YOUTUBE, ids = setOf("pivot_bar"), tabs = listOf("Subscriptions"))))
    }

    @Test fun shortsWinOverHome() {
        val both = snap(TargetApp.YOUTUBE, ids = setOf("pivot_bar", "reel_player_page_container"), tabs = listOf("Home"))
        assertEquals(Surface.SHORT_VIDEOS, FeedRules.detect(both))
    }

    @Test fun instagramReelsAndHome() {
        assertEquals(Surface.SHORT_VIDEOS, FeedRules.detect(snap(TargetApp.INSTAGRAM, ids = setOf("clips_viewer_view_pager"))))
        assertEquals(Surface.HOME_FEED, FeedRules.detect(snap(TargetApp.INSTAGRAM, selectedIds = setOf("feed_tab"))))
        assertNull(FeedRules.detect(snap(TargetApp.INSTAGRAM, selectedIds = setOf("profile_tab"))), "profile isn't a feed")
        assertNull(FeedRules.detect(snap(TargetApp.INSTAGRAM, ids = setOf("direct_inbox_list"))), "messages aren't a feed")
    }

    @Test fun tabLabelsMatchWholeWordsOnly() {
        assertTrue(SurfaceRule.labelMatches("Home", "Home"))
        assertTrue(SurfaceRule.labelMatches("home", "Home"))
        assertTrue(SurfaceRule.labelMatches("Home, tab 1 of 5", "Home"))
        assertTrue(SurfaceRule.labelMatches("  Home ", "Home"))
        assertFalse(SurfaceRule.labelMatches("Homework", "Home"))
        assertFalse(SurfaceRule.labelMatches("Go Home", "Home"))
    }

    @Test fun facebookReelsTabAndHomeTab() {
        assertEquals(Surface.SHORT_VIDEOS, FeedRules.detect(snap(TargetApp.FACEBOOK, tabs = listOf("Reels, tab 2 of 6"))))
        assertEquals(Surface.HOME_FEED, FeedRules.detect(snap(TargetApp.FACEBOOK, tabs = listOf("Home, tab 1 of 6"))))
        assertNull(FeedRules.detect(snap(TargetApp.FACEBOOK, tabs = listOf("Marketplace, tab 4 of 6"))))
    }

    @Test fun xRedditLinkedInHomeTabs() {
        assertEquals(Surface.HOME_FEED, FeedRules.detect(snap(TargetApp.X, tabs = listOf("Home"))))
        assertEquals(Surface.HOME_FEED, FeedRules.detect(snap(TargetApp.REDDIT, tabs = listOf("Popular"))))
        assertEquals(Surface.HOME_FEED, FeedRules.detect(snap(TargetApp.LINKEDIN, tabs = listOf("Home"))))
        assertNull(FeedRules.detect(snap(TargetApp.LINKEDIN, tabs = listOf("Jobs"))))
    }

    @Test fun otherAppsAreIgnored() {
        assertNull(FeedRules.detect(ScreenSnapshot("com.whatsapp", setOf("reel_recycler"), emptySet(), listOf("Home"))))
    }

    @Test fun everyAppHasARuleAndShortVideoNamesMatchRules() {
        for (app in TargetApp.entries) {
            val rules = FeedRules.rules[app].orEmpty()
            assertTrue(rules.any { it.surface == Surface.HOME_FEED }, "${app.title} home rule")
            assertEquals(app.shortVideoName != null, rules.any { it.surface == Surface.SHORT_VIDEOS }, "${app.title} short-video rule")
        }
    }
}
