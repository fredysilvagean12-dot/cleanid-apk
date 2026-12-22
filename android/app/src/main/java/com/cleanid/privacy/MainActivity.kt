package com.cleanid.privacy

import android.graphics.Color
import android.os.Bundle
import android.view.ViewGroup
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.getcapacitor.BridgeActivity

/**
 * Main CleanID Activity.
 * - Registers custom CleanIdPrivacyPlugin
 * - Keeps status bar (time/battery) and navigation bar ALWAYS visible
 * - Applies strict WindowInsets padding so content never overlaps system bars
 *   on Android 15/16 edge-to-edge devices
 * - Cleans up pending ephemeral session directories on resume
 */
class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(CleanIdPrivacyPlugin::class.java)
        super.onCreate(savedInstanceState)

        // Ensure system bars remain visible and styled for dark CleanID chrome
        WindowCompat.setDecorFitsSystemWindows(window, true)
        window.statusBarColor = Color.parseColor("#080D16")
        window.navigationBarColor = Color.parseColor("#080D16")
        val insetsController = WindowCompat.getInsetsController(window, window.decorView)
        insetsController.isAppearanceLightStatusBars = false
        insetsController.isAppearanceLightNavigationBars = false

        // Apply strict WindowInsets padding on root content view (API 35/36 safe)
        val contentRoot = findViewById<ViewGroup>(android.R.id.content)
        if (contentRoot != null) {
            contentRoot.setBackgroundColor(Color.parseColor("#080D16"))
            ViewCompat.setOnApplyWindowInsetsListener(contentRoot) { v, insets ->
                val bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
                )
                val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
                val bottomPad = maxOf(bars.bottom, ime.bottom)
                v.setPadding(bars.left, bars.top, bars.right, bottomPad)
                insets
            }
            ViewCompat.requestApplyInsets(contentRoot)
        }
    }

    override fun onResume() {
        super.onResume()
        // Reclaim ephemeral WebView data directories once :cleanid_browser exits
        SessionStorageManager.flushPendingWipes(applicationContext)
    }
}
