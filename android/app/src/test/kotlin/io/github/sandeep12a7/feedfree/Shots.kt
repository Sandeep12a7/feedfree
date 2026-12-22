package io.github.sandeep12a7.feedfree

import android.graphics.Bitmap
import java.io.File

/** Saves a picture of a screen to app/build/screens, so a person can look at what the tests drew. */
object Shots {
    private val dir = File("build/screens").apply { mkdirs() }

    fun save(name: String, bitmap: Bitmap) {
        File(dir, "$name.png").outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
}
