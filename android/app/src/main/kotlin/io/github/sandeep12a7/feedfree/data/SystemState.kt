package io.github.sandeep12a7.feedfree.data

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import io.github.sandeep12a7.feedfree.core.TargetApp
import io.github.sandeep12a7.feedfree.service.FeedFreeService

/** What FeedFree needs to know about the phone, and the system screens it opens. */
object SystemState {
    fun isServiceOn(context: Context): Boolean {
        val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
        val ours = ComponentName(context, FeedFreeService::class.java)
        return enabled.split(':').any { ComponentName.unflattenFromString(it) == ours }
    }

    fun isInstalled(context: Context, app: TargetApp): Boolean = try {
        context.packageManager.getPackageInfo(app.packageName, 0)
        true
    } catch (e: PackageManager.NameNotFoundException) {
        false
    }

    fun openAccessibilitySettings(context: Context) {
        val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    /** App info, where Android 13+ hides "Allow restricted settings" for apps installed from a file. */
    fun openAppInfo(context: Context) {
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun reportProblem(context: Context, version: String) {
        val body = "FeedFree for Android $version\n\nWhich app and screen:\n\nWhat you expected, and what happened instead:\n"
        val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:"))
            .putExtra(Intent.EXTRA_EMAIL, arrayOf(SUPPORT_EMAIL))
            .putExtra(Intent.EXTRA_SUBJECT, "FeedFree for Android $version: something looks wrong")
            .putExtra(Intent.EXTRA_TEXT, body)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        runCatching { context.startActivity(intent) }
    }

    const val SUPPORT_EMAIL = "vaskurisandeep@gmail.com"
    const val PRIVACY_URL = "https://sandeep12a7.github.io/feedfree/privacy.html"
}
