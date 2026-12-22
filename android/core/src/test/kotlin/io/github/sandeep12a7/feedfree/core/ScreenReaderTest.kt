package io.github.sandeep12a7.feedfree.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ScreenReaderTest {
    class Node(
        val id: String? = null,
        val desc: String? = null,
        val selected: Boolean = false,
        val visible: Boolean = true,
        val box: Box = Box(0, 0, 1080, 2400),
        val children: List<Node> = emptyList(),
    )

    private val access = object : NodeAccess<Node> {
        override fun childCount(node: Node) = node.children.size
        override fun child(node: Node, index: Int) = node.children[index]
        override fun viewId(node: Node) = node.id
        override fun isSelected(node: Node) = node.selected
        override fun isVisible(node: Node) = node.visible
        override fun description(node: Node) = node.desc
        override fun bounds(node: Node) = node.box
    }

    private val tabBar = Box(0, 2200, 1080, 2400)

    @Test fun youtubeHomeScreen() {
        val root = Node(
            children = listOf(
                Node("com.google.android.youtube:id/results"),
                Node(
                    "com.google.android.youtube:id/pivot_bar",
                    box = tabBar,
                    children = listOf(
                        Node(desc = "Home", selected = true, box = Box(0, 2200, 200, 2400)),
                        Node(desc = "Shorts", box = Box(200, 2200, 400, 2400)),
                    ),
                ),
            ),
        )
        val read = ScreenReader.read("com.google.android.youtube", root, access, 2400)
        assertEquals(Surface.HOME_FEED, FeedRules.detect(read.snapshot))
        assertEquals(2200, read.bottomBarTop)
    }

    @Test fun hiddenViewsDontCount() {
        val root = Node(children = listOf(Node("com.google.android.youtube:id/reel_recycler", visible = false)))
        val read = ScreenReader.read("com.google.android.youtube", root, access, 2400)
        assertTrue(read.snapshot.viewIds.isEmpty())
        assertNull(FeedRules.detect(read.snapshot))
    }

    @Test fun selectedTabWithoutABarIdUsesItsRow() {
        val root = Node(
            children = listOf(
                Node(box = Box(0, 2210, 1080, 2400), children = listOf(Node(desc = "Home, tab 1 of 5", selected = true, box = Box(0, 2210, 216, 2400)))),
            ),
        )
        val read = ScreenReader.read("com.twitter.android", root, access, 2400)
        assertEquals(Surface.HOME_FEED, FeedRules.detect(read.snapshot))
        assertEquals(2210, read.bottomBarTop)
    }

    @Test fun aSelectedTabAtTheTopIsNotATabBar() {
        val root = Node(children = listOf(Node(desc = "Home", selected = true, box = Box(0, 100, 200, 200))))
        assertNull(ScreenReader.read("com.linkedin.android", root, access, 2400).bottomBarTop)
    }

    @Test fun stopsAfterTheNodeLimit() {
        val wide = Node(children = List(5000) { Node("com.x:id/item$it") })
        val read = ScreenReader.read("com.twitter.android", wide, access, 2400, maxNodes = 100)
        assertTrue(read.snapshot.viewIds.size < 100)
    }
}
