package io.github.sandeep12a7.feedfree.ui

import android.app.TimePickerDialog
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.text.format.DateFormat
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.sandeep12a7.feedfree.FeedFreeApp
import io.github.sandeep12a7.feedfree.core.Policy
import io.github.sandeep12a7.feedfree.core.TargetApp
import io.github.sandeep12a7.feedfree.data.Store
import io.github.sandeep12a7.feedfree.data.SystemState
import kotlinx.coroutines.delay
import java.time.LocalDateTime

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val store = (application as FeedFreeApp).store
        setContent { FeedFreeTheme { Root(store) } }
    }
}

@Composable
private fun Root(store: Store) {
    val context = LocalContext.current
    val settings by store.settings.collectAsStateWithLifecycle()
    val stats by store.stats.collectAsStateWithLifecycle()
    var serviceOn by remember { mutableStateOf(SystemState.isServiceOn(context)) }
    var installed by remember { mutableStateOf(TargetApp.entries.filter { SystemState.isInstalled(context, it) }.toSet()) }
    var showSettings by rememberSaveable { mutableStateOf(false) }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    val version = remember {
        runCatching { context.packageManager.getPackageInfo(context.packageName, 0).versionName }.getOrNull() ?: ""
    }

    LifecycleResumeEffect(Unit) {
        serviceOn = SystemState.isServiceOn(context)
        installed = TargetApp.entries.filter { SystemState.isInstalled(context, it) }.toSet()
        onPauseOrDispose { }
    }
    // A countdown while paused; otherwise just keep "now" fresh
    LaunchedEffect(settings.pausedUntil) {
        while (true) {
            now = System.currentTimeMillis()
            delay(if (settings.pausedUntil > now) 1_000 else 30_000)
        }
    }

    if (!settings.onboarded && !serviceOn) {
        OnboardingScreen(
            onAgree = {
                store.updateSettings { it.copy(onboarded = true) }
                SystemState.openAccessibilitySettings(context)
            },
            onLater = { store.updateSettings { it.copy(onboarded = true) } },
            onRestricted = { SystemState.openAppInfo(context) },
        )
        return
    }

    if (showSettings) {
        BackHandler { showSettings = false }
        SettingsScreen(
            settings = settings,
            version = version,
            actions = SettingsActions(
                back = { showSettings = false },
                change = { store.updateSettings(it) },
                pickTime = { current, onPicked ->
                    TimePickerDialog(
                        context,
                        { _, h, m -> onPicked("%02d:%02d".format(h, m)) },
                        current.take(2).toInt(),
                        current.takeLast(2).toInt(),
                        DateFormat.is24HourFormat(context),
                    ).show()
                },
                openPrivacy = {
                    runCatching {
                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(SystemState.PRIVACY_URL)))
                    }
                },
                reportProblem = { SystemState.reportProblem(context, version) },
                openAccessibility = { SystemState.openAccessibilitySettings(context) },
            ),
        )
        return
    }

    HomeScreen(
        state = HomeState(settings, stats, serviceOn, installed, now, LocalDateTime.now()),
        actions = HomeActions(
            setEnabled = { on -> store.updateSettings { it.copy(enabled = on) } },
            pause = { minutes -> store.updateSettings { Policy.pauseFor(it, minutes, System.currentTimeMillis()) } },
            resume = { store.updateSettings { Policy.resume(it) } },
            changeApp = { app, change -> store.updateSettings { it.withApp(app, change) } },
            turnOnService = { SystemState.openAccessibilitySettings(context) },
            openSettings = { showSettings = true },
        ),
    )
}
