package io.github.sandeep12a7.feedfree

import android.app.Application
import io.github.sandeep12a7.feedfree.data.Store

class FeedFreeApp : Application() {
    val store: Store by lazy { Store(this) }
}
