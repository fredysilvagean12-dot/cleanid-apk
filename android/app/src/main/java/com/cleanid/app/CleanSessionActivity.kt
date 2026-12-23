package com.cleanid.app

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebViewDatabase
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import java.io.ByteArrayInputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger
import java.util.regex.Pattern
import org.json.JSONObject

/**
 * Isolated WebView browser running in its own Android process (:cleanid_browser).
 * On Android 9+ (API 28+), calls WebView.setDataDirectorySuffix() before WebView creation
 * so cookies, localStorage, IndexedDB and cache are separated at the OS filesystem level.
 *
 * Strictly obeys app display rules:
 * - Portrait orientation
 * - Visible status & navigation bars
 * - Strict WindowInsets padding on root container (never touches clock/battery or nav buttons)
 */
class CleanSessionActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_URL = "extra_url"
        const val EXTRA_PROFILE_ID = "extra_profile_id"
        const val EXTRA_PROFILE_NAME = "extra_profile_name"
        const val EXTRA_USER_AGENT = "extra_user_agent"
        const val EXTRA_BLOCK_TRACKERS = "extra_block_trackers"
        const val EXTRA_BLOCK_THIRD_PARTY_COOKIES = "extra_block_3p_cookies"
        const val EXTRA_STRIP_URL_PARAMS = "extra_strip_url_params"
        const val EXTRA_SEND_DNT_GPC = "extra_send_dnt_gpc"
        const val EXTRA_DISABLE_GEOLOCATION = "extra_disable_geo"
        const val EXTRA_REDUCE_WEBRTC = "extra_reduce_webrtc"
        const val EXTRA_STRICT_SHIELD = "extra_strict_shield"
        const val EXTRA_ENABLE_JS = "extra_enable_js"
        const val EXTRA_EPHEMERAL = "extra_ephemeral"
        const val EXTRA_CLEAN_BEFORE_LAUNCH = "extra_clean_before_launch"
        const val EXTRA_MAIL_ADDRESS = "extra_mail_address"
        const val EXTRA_MAIL_TOKEN = "extra_mail_token"
        const val EXTRA_LATEST_OTP = "extra_latest_otp"
        const val EXTRA_CUSTOM_DOMAINS = "extra_custom_domains"

        private var dataDirInitializedSuffix: String? = null
    }

    private lateinit var webView: WebView
    private lateinit var urlInput: EditText
    private lateinit var shieldBadge: TextView
    private lateinit var progressBar: ProgressBar
    private lateinit var statusDot: TextView

    private var profileId: String = "default"
    private var profileName: String = "Sesión Limpia"
    private var sessionSuffix: String = "default"
    private var blockTrackers: Boolean = true
    private var blockThirdPartyCookies: Boolean = true
    private var stripUrlParams: Boolean = true
    private var sendDntGpc: Boolean = true
    private var disableGeolocation: Boolean = true
    private var reduceWebRtc: Boolean = true
    private var strictShield: Boolean = false
    private var enableJs: Boolean = true
    private var ephemeral: Boolean = true
    private var cleanBeforeLaunch: Boolean = true
    private var mailAddress: String = ""
    private var mailToken: String = ""
    private var latestOtp: String = ""
    private var customDomains: Set<String> = emptySet()

    @Volatile
    private var currentMainHost: String = ""
    private val blockedCount = AtomicInteger(0)
    private val strippedCount = AtomicInteger(0)
    private val blockedMap = ConcurrentHashMap<String, Int>()
    private val recentStripped = mutableListOf<String>()
    private var alreadyWipedOnClose = false

    override fun onCreate(savedInstanceState: Bundle?) {
        // Read container config BEFORE initializing any WebView instance
        profileId = intent.getStringExtra(EXTRA_PROFILE_ID) ?: "default"
        profileName = intent.getStringExtra(EXTRA_PROFILE_NAME) ?: "Sesión Limpia"
        sessionSuffix = SessionStorageManager.sanitizeSuffix(profileId)
        blockTrackers = intent.getBooleanExtra(EXTRA_BLOCK_TRACKERS, true)
        blockThirdPartyCookies = intent.getBooleanExtra(EXTRA_BLOCK_THIRD_PARTY_COOKIES, true)
        stripUrlParams = intent.getBooleanExtra(EXTRA_STRIP_URL_PARAMS, true)
        sendDntGpc = intent.getBooleanExtra(EXTRA_SEND_DNT_GPC, true)
        disableGeolocation = intent.getBooleanExtra(EXTRA_DISABLE_GEOLOCATION, true)
        reduceWebRtc = intent.getBooleanExtra(EXTRA_REDUCE_WEBRTC, true)
        strictShield = intent.getBooleanExtra(EXTRA_STRICT_SHIELD, false)
        enableJs = intent.getBooleanExtra(EXTRA_ENABLE_JS, true)
        ephemeral = intent.getBooleanExtra(EXTRA_EPHEMERAL, true)
        cleanBeforeLaunch = intent.getBooleanExtra(EXTRA_CLEAN_BEFORE_LAUNCH, true)
        mailAddress = intent.getStringExtra(EXTRA_MAIL_ADDRESS) ?: ""
        mailToken = intent.getStringExtra(EXTRA_MAIL_TOKEN) ?: ""
        latestOtp = intent.getStringExtra(EXTRA_LATEST_OTP) ?: ""
        val extraCustom = intent.getStringArrayListExtra(EXTRA_CUSTOM_DOMAINS) ?: arrayListOf()
        customDomains = extraCustom.map { it.trim().lowercase() }.filter { it.isNotEmpty() }.toSet()

        // Android 9+ real filesystem-level WebView isolation
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && dataDirInitializedSuffix == null) {
            try {
                WebView.setDataDirectorySuffix("cleanid_$sessionSuffix")
                dataDirInitializedSuffix = sessionSuffix
            } catch (_: IllegalStateException) {
                // Suffix already set for this process lifecycle
            }
        }

        super.onCreate(savedInstanceState)

        // Keep status bar and navigation bar ALWAYS visible with dark theme contrast
        WindowCompat.setDecorFitsSystemWindows(window, true)
        window.statusBarColor = Color.parseColor("#0B0F14")
        window.navigationBarColor = Color.parseColor("#0B0F14")
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = false
        controller.isAppearanceLightNavigationBars = false

        val root = buildLayout()
        setContentView(root)

        // Strict Safe Area WindowInsets padding (Android 15/16 edge-to-edge safe)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            val bottomPad = maxOf(bars.bottom, ime.bottom)
            v.setPadding(bars.left, bars.top, bars.right, bottomPad)
            insets
        }

        configureWebView()

        // Deep pre-launch purge before loading the new identity session
        if (cleanBeforeLaunch) {
            clearLiveWebSession()
        }

        val initialRaw = intent.getStringExtra(EXTRA_URL) ?: "https://duckduckgo.com/"
        val initialSanitized = sanitizeIfEnabled(initialRaw)
        currentMainHost = safeHost(initialSanitized)
        urlInput.setText(initialSanitized)
        SessionStatsStore.recordSessionLaunch(applicationContext, profileId, profileName, initialSanitized)
        loadUrlWithHeaders(initialSanitized)
    }

    private fun dp(value: Int): Int =
        TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics
        ).toInt()

    private fun roundedBg(fillHex: String, strokeHex: String? = null, radiusDp: Int = 12): GradientDrawable =
        GradientDrawable().apply {
            setColor(Color.parseColor(fillHex))
            cornerRadius = dp(radiusDp).toFloat()
            if (strokeHex != null) {
                setStroke(dp(1), Color.parseColor(strokeHex))
            }
        }

    private fun buildLayout(): LinearLayout {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0B0F14"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        // Top toolbar (CleanID Shield Bar)
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0B1322"))
            setPadding(dp(8), dp(8), dp(8), dp(8))
        }

        // Back / Close icon button
        val closeBtn = TextView(this).apply {
            text = "✕"
            setTextColor(Color.parseColor("#CBD5E1"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            gravity = Gravity.CENTER
            background = roundedBg("#142033", "#243248", 10)
            layoutParams = LinearLayout.LayoutParams(dp(36), dp(36))
            setOnClickListener { confirmOrFinish() }
        }
        topBar.addView(closeBtn)

        // URL container
        val urlBox = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = roundedBg("#070C14", "#1E293B", 12)
            setPadding(dp(10), dp(0), dp(8), dp(0))
            layoutParams = LinearLayout.LayoutParams(0, dp(38), 1f).apply {
                marginStart = dp(6)
                marginEnd = dp(6)
            }
        }

        statusDot = TextView(this).apply {
            text = "🔒"
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            setPadding(0, 0, dp(5), 0)
        }
        urlBox.addView(statusDot)

        urlInput = EditText(this).apply {
            setSingleLine(true)
            setBackgroundColor(Color.TRANSPARENT)
            setTextColor(Color.parseColor("#E2E8F0"))
            setHintTextColor(Color.parseColor("#64748B"))
            hint = "https://..."
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
            imeOptions = EditorInfo.IME_ACTION_GO
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f)
            setOnEditorActionListener { _, actionId, event ->
                if (actionId == EditorInfo.IME_ACTION_GO ||
                    (event != null && event.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)
                ) {
                    val target = sanitizeIfEnabled(text.toString())
                    loadUrlWithHeaders(target)
                    true
                } else {
                    false
                }
            }
        }
        urlBox.addView(urlInput)
        topBar.addView(urlBox)

        // Shield counter badge
        shieldBadge = TextView(this).apply {
            text = "🛡 0"
            setTextColor(Color.parseColor("#34D399"))
            setTypeface(typeface, Typeface.BOLD)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f)
            gravity = Gravity.CENTER
            background = roundedBg("#0A2420", "#10B981", 10)
            setPadding(dp(8), dp(0), dp(8), dp(0))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                dp(36)
            )
            setOnClickListener { showShieldDialog() }
        }
        topBar.addView(shieldBadge)

        root.addView(topBar)

        // Thin container info strip
        val infoStrip = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0D182A"))
            setPadding(dp(12), dp(4), dp(12), dp(4))
        }
        val modeText = if (ephemeral) "EFÍMERO" else "AISLADO"
        val shieldModeText = if (strictShield) "ESTRICTO" else "EQUILIBRADO"
        val stripLabel = TextView(this).apply {
            text = "CleanID · $profileName · $modeText · $shieldModeText"
            setTextColor(Color.parseColor("#67E8F9"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        infoStrip.addView(stripLabel)

        val reloadText = TextView(this).apply {
            text = "↻"
            setTextColor(Color.parseColor("#94A3B8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            setPadding(dp(10), 0, dp(4), 0)
            setOnClickListener { webView.reload() }
        }
        infoStrip.addView(reloadText)

        root.addView(infoStrip)

        // Floating quick-access Identity Bar (Copiar correo virgen / Ver OTP)
        val quickBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0F1720"))
            setPadding(dp(8), dp(5), dp(8), dp(5))
        }

        val copyMailBtn = TextView(this).apply {
            text = if (mailAddress.isNotEmpty()) "📧 Copiar correo" else "📧 Sin buzón Guerrilla Mail"
            setTextColor(Color.parseColor(if (mailAddress.isNotEmpty()) "#67E8F9" else "#94A3B8"))
            setTypeface(typeface, Typeface.BOLD)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            gravity = Gravity.CENTER
            background = roundedBg("#0C1E26", if (mailAddress.isNotEmpty()) "#06B6D4" else "#475569", 9)
            setPadding(dp(8), dp(6), dp(8), dp(6))
            layoutParams = LinearLayout.LayoutParams(0, dp(32), 1f).apply {
                marginEnd = dp(5)
            }
            setOnClickListener {
                if (mailAddress.isEmpty()) {
                    Toast.makeText(
                        this@CleanSessionActivity,
                        "Genera primero un Correo Virgen en la pestaña Correo.",
                        Toast.LENGTH_SHORT
                    ).show()
                } else {
                    copyTextToClipboard("CleanID Correo", mailAddress)
                    Toast.makeText(
                        this@CleanSessionActivity,
                        "Correo copiado: $mailAddress",
                        Toast.LENGTH_SHORT
                    ).show()
                }
            }
        }
        quickBar.addView(copyMailBtn)

        val otpBtn = TextView(this).apply {
            text = if (latestOtp.isNotEmpty()) "🔑 OTP: $latestOtp" else "🔑 Ver código OTP"
            setTextColor(Color.parseColor(if (mailToken.isNotEmpty() || latestOtp.isNotEmpty()) "#34D399" else "#94A3B8"))
            setTypeface(typeface, Typeface.BOLD)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            gravity = Gravity.CENTER
            background = roundedBg("#0B261E", if (mailToken.isNotEmpty() || latestOtp.isNotEmpty()) "#10B981" else "#475569", 9)
            setPadding(dp(8), dp(6), dp(8), dp(6))
            layoutParams = LinearLayout.LayoutParams(0, dp(32), 1f).apply {
                marginStart = dp(5)
            }
            setOnClickListener { fetchAndShowOtpDialog(this) }
        }
        quickBar.addView(otpBtn)

        root.addView(quickBar)

        // Progress bar
        progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progress = 0
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3))
            visibility = View.GONE
        }
        root.addView(progressBar)

        // WebView
        webView = WebView(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
            setBackgroundColor(Color.parseColor("#0B1120"))
        }
        root.addView(webView)

        // Bottom control bar
        val bottomBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0B1322"))
            setPadding(dp(10), dp(6), dp(10), dp(6))
        }

        val backBtn = makeBottomBtn("←") {
            if (webView.canGoBack()) webView.goBack()
        }
        val fwdBtn = makeBottomBtn("→") {
            if (webView.canGoForward()) webView.goForward()
        }
        val shieldBtn = makeBottomBtn("Escudo") { showShieldDialog() }
        val wipeBtn = TextView(this).apply {
            text = "Purgar y Cerrar"
            setTextColor(Color.parseColor("#FCA5A5"))
            setTypeface(typeface, Typeface.BOLD)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            gravity = Gravity.CENTER
            background = roundedBg("#2B1118", "#7F1D1D", 10)
            setPadding(dp(12), dp(8), dp(12), dp(8))
            layoutParams = LinearLayout.LayoutParams(0, dp(36), 1.6f).apply {
                marginStart = dp(6)
            }
            setOnClickListener { wipeAndExit() }
        }

        bottomBar.addView(backBtn)
        bottomBar.addView(fwdBtn)
        bottomBar.addView(shieldBtn)
        bottomBar.addView(wipeBtn)
        root.addView(bottomBar)

        return root
    }

    private fun makeBottomBtn(label: String, onClick: () -> Unit): TextView =
        TextView(this).apply {
            text = label
            setTextColor(Color.parseColor("#CBD5E1"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
            gravity = Gravity.CENTER
            background = roundedBg("#132035", "#243248", 10)
            layoutParams = LinearLayout.LayoutParams(0, dp(36), 1f).apply {
                marginEnd = dp(5)
            }
            setOnClickListener { onClick() }
        }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val cm = CookieManager.getInstance()
        cm.setAcceptCookie(true)
        cm.setAcceptThirdPartyCookies(webView, !blockThirdPartyCookies)

        val settings = webView.settings
        settings.javaScriptEnabled = enableJs
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.cacheMode = if (ephemeral) WebSettings.LOAD_NO_CACHE else WebSettings.LOAD_DEFAULT
        settings.setSupportMultipleWindows(false)
        settings.javaScriptCanOpenWindowsAutomatically = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.saveFormData = false
        settings.setGeolocationEnabled(!disableGeolocation)
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = true
        settings.displayZoomControls = false
        settings.mediaPlaybackRequiresUserGesture = true
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.safeBrowsingEnabled = true
        }

        val customUa = intent.getStringExtra(EXTRA_USER_AGENT)
        if (!customUa.isNullOrBlank()) {
            settings.userAgentString = customUa
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progressBar.progress = newProgress
                progressBar.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                if (disableGeolocation) {
                    callback?.invoke(origin, false, false)
                } else {
                    callback?.invoke(origin, true, false)
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                // Deny sensitive hardware permissions by default inside privacy container
                request?.deny()
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                if (!blockTrackers || request == null) return null
                val reqUrl = request.url?.toString() ?: return null
                val blockedDomain = TrackerBlocker.shouldBlock(
                    reqUrl,
                    currentMainHost,
                    strictShield,
                    customDomains
                )
                if (blockedDomain != null) {
                    val count = blockedCount.incrementAndGet()
                    synchronized(blockedMap) {
                        blockedMap[blockedDomain] = (blockedMap[blockedDomain] ?: 0) + 1
                    }
                    SessionStatsStore.recordTrackerBlocked(applicationContext, blockedDomain, 1)
                    runOnUiThread { updateShieldBadge(count) }
                    return WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        204,
                        "No Content",
                        mapOf("X-CleanID-Shield" to "blocked"),
                        ByteArrayInputStream(ByteArray(0))
                    )
                }
                return null
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: ""
                if (scheme != "http" && scheme != "https") {
                    // Prevent leaking session out to external native apps silently
                    Toast.makeText(
                        this@CleanSessionActivity,
                        "CleanID bloqueó salto a app externa ($scheme://)",
                        Toast.LENGTH_SHORT
                    ).show()
                    return true
                }
                val clean = sanitizeIfEnabled(uri.toString())
                if (clean != uri.toString()) {
                    loadUrlWithHeaders(clean)
                    return true
                }
                return false
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                if (!url.isNullOrEmpty()) {
                    currentMainHost = safeHost(url)
                    urlInput.setText(url)
                    statusDot.text = if (url.startsWith("https://")) "🔒" else "⚠"
                }
                injectPrivacyShim(view)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (!url.isNullOrEmpty()) {
                    urlInput.setText(url)
                }
                CookieManager.getInstance().flush()
            }
        }
    }

    private fun injectPrivacyShim(view: WebView?) {
        if (!enableJs || view == null) return
        val dntJs = if (sendDntGpc) {
            """
            try { Object.defineProperty(navigator, 'doNotTrack', { get: () => '1', configurable: true }); } catch(e){}
            try { Object.defineProperty(navigator, 'globalPrivacyControl', { get: () => true, configurable: true }); } catch(e){}
            """.trimIndent()
        } else ""

        val webrtcJs = if (reduceWebRtc) {
            """
            try {
              const OrigRTC = window.RTCPeerConnection || window.webkitRTCPeerConnection;
              if (OrigRTC) {
                const WrappedRTC = function(cfg, c) {
                  if (cfg && Array.isArray(cfg.iceServers)) {
                    cfg = Object.assign({}, cfg, { iceTransportPolicy: 'relay' });
                  }
                  return new OrigRTC(cfg, c);
                };
                WrappedRTC.prototype = OrigRTC.prototype;
                window.RTCPeerConnection = WrappedRTC;
                window.webkitRTCPeerConnection = WrappedRTC;
              }
            } catch(e){}
            """.trimIndent()
        } else ""

        val beaconJs = if (blockTrackers) {
            """
            try {
              const origBeacon = navigator.sendBeacon ? navigator.sendBeacon.bind(navigator) : null;
              if (origBeacon) {
                navigator.sendBeacon = function(u, data) {
                  const s = String(u || '').toLowerCase();
                  if (/(analytics|doubleclick|fbevents|pixel|telemetry|sentry|appsflyer|adjust|hotjar|mixpanel|segment)/.test(s)) {
                    return true;
                  }
                  return origBeacon(u, data);
                };
              }
            } catch(e){}
            """.trimIndent()
        } else ""

        val script = "(function(){ $dntJs\n$webrtcJs\n$beaconJs })();"
        view.evaluateJavascript(script, null)
    }

    private fun sanitizeIfEnabled(rawUrl: String): String {
        val trimmed = rawUrl.trim()
        val withScheme = if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            trimmed
        } else {
            "https://$trimmed"
        }
        if (!stripUrlParams) return withScheme
        val result = UrlSanitizer.sanitize(withScheme)
        if (result.removedParams.isNotEmpty()) {
            strippedCount.addAndGet(result.removedParams.size)
            synchronized(recentStripped) {
                recentStripped.addAll(result.removedParams)
                if (recentStripped.size > 30) {
                    val drop = recentStripped.size - 30
                    repeat(drop) { recentStripped.removeAt(0) }
                }
            }
            SessionStatsStore.recordParamsStripped(
                applicationContext,
                result.removedParams.size,
                safeHost(result.cleanUrl)
            )
        }
        return result.cleanUrl
    }

    private fun loadUrlWithHeaders(url: String) {
        currentMainHost = safeHost(url)
        val headers = mutableMapOf<String, String>()
        if (sendDntGpc) {
            headers["DNT"] = "1"
            headers["Sec-GPC"] = "1"
        }
        webView.loadUrl(url, headers)
    }

    private fun updateShieldBadge(count: Int) {
        shieldBadge.text = "🛡 $count"
    }

    private fun safeHost(url: String): String = try {
        Uri.parse(url).host?.lowercase() ?: ""
    } catch (_: Exception) {
        ""
    }

    private fun showShieldDialog() {
        val topBlocked = blockedMap.entries
            .sortedByDescending { it.value }
            .take(8)
            .joinToString("\n") { "• ${it.key} (×${it.value})" }
            .ifEmpty { "• Ningún rastreador bloqueado aún" }

        val strippedSummary = synchronized(recentStripped) {
            recentStripped.distinct().take(10).joinToString(", ")
        }.ifEmpty { "Ninguno" }

        val message = buildString {
            appendLine("Contenedor: cleanid_$sessionSuffix")
            appendLine("Modo: ${if (ephemeral) "Efímero (se purga al cerrar)" else "Persistente aislado"}")
            appendLine("Escudo: ${if (strictShield) "Estricto" else "Equilibrado"}")
            appendLine("Cookies 3ros: ${if (blockThirdPartyCookies) "Bloqueadas" else "Permitidas"}")
            appendLine("DNT/GPC: ${if (sendDntGpc) "Activo" else "Inactivo"}")
            appendLine("Rastreadores bloqueados: ${blockedCount.get()}")
            appendLine("Parámetros limpiados: ${strippedCount.get()} ($strippedSummary)")
            appendLine()
            appendLine("Top dominios interceptados:")
            append(topBlocked)
        }

        val toggleLabel = if (strictShield) "Cambiar a Equilibrado" else "Activar Estricto"

        AlertDialog.Builder(this)
            .setTitle("🛡 Escudo CleanID Activo")
            .setMessage(message)
            .setPositiveButton("Cerrar") { d, _ -> d.dismiss() }
            .setNeutralButton(toggleLabel) { _, _ ->
                strictShield = !strictShield
                Toast.makeText(
                    this,
                    if (strictShield) "Escudo Estricto activado" else "Escudo Equilibrado activado",
                    Toast.LENGTH_SHORT
                ).show()
                webView.reload()
            }
            .setNegativeButton("Limpiar cookies") { _, _ ->
                clearLiveWebSession()
                Toast.makeText(this, "Cookies y caché limpiadas.", Toast.LENGTH_SHORT).show()
            }
            .show()
    }

    private fun clearLiveWebSession() {
        try {
            webView.clearCache(true)
            webView.clearHistory()
            webView.clearFormData()
        } catch (_: Exception) {
        }
        try {
            val cm = CookieManager.getInstance()
            cm.removeAllCookies(null)
            cm.removeSessionCookies(null)
            cm.flush()
        } catch (_: Exception) {
        }
        try {
            WebStorage.getInstance().deleteAllData()
        } catch (_: Exception) {
        }
        try {
            val db = WebViewDatabase.getInstance(applicationContext)
            db.clearFormData()
            db.clearHttpAuthUsernamePassword()
        } catch (_: Exception) {
        }
    }

    private fun wipeAndExit() {
        alreadyWipedOnClose = true
        clearLiveWebSession()
        SessionStorageManager.markPendingWipe(applicationContext, sessionSuffix)
        SessionStatsStore.recordBatchSummary(
            applicationContext,
            profileId,
            profileName,
            blockedCount.get(),
            strippedCount.get()
        )
        SessionStatsStore.recordWipe(
            applicationContext,
            0L,
            "Contenedor purgado: $profileName",
            "Se marcaron cookies, caché y carpeta cleanid_$sessionSuffix para borrado.",
            profileId
        )
        Toast.makeText(this, "Sesión purgada.", Toast.LENGTH_SHORT).show()
        finish()
    }

    private fun copyTextToClipboard(label: String, value: String) {
        try {
            val cb = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cb.setPrimaryClip(ClipData.newPlainText(label, value))
        } catch (_: Exception) {
        }
    }

    private fun extractOtpFromText(subject: String, body: String): String? {
        val combined = "$subject $body".replace(Regex("\\s+"), " ")
        val patterns = listOf(
            Pattern.compile("(?:c[oó]digo|code|otp|pin|token|clave|verification|verificaci[oó]n|confirmaci[oó]n|passcode)\\D{0,28}\\b(\\d{4,8})\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(\\d{4,8})\\b\\D{0,24}(?:is your|es tu|code|c[oó]digo|otp|to verify|para verificar)", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(\\d{4,8})\\b")
        )
        for ((idx, p) in patterns.withIndex()) {
            val m = p.matcher(combined)
            while (m.find()) {
                val candidate = m.group(1) ?: continue
                if (idx == 2 && candidate.length == 4) {
                    val year = candidate.toIntOrNull() ?: 0
                    if (year in 1990..2035) continue
                }
                return candidate
            }
        }
        return null
    }

    private fun fetchAndShowOtpDialog(otpButton: TextView) {
        if (mailToken.isEmpty()) {
            if (latestOtp.isNotEmpty()) {
                showOtpResultDialog(latestOtp, mailAddress)
            } else {
                Toast.makeText(
                    this,
                    "No hay buzón Guerrilla Mail activo. Genera uno en la pestaña Correo.",
                    Toast.LENGTH_SHORT
                ).show()
            }
            return
        }

        Toast.makeText(this, "Consultando bandeja Guerrilla Mail…", Toast.LENGTH_SHORT).show()
        Thread {
            var foundOtp: String? = latestOtp.ifEmpty { null }
            var foundSubject = ""
            var errorMsg: String? = null
            try {
                val encodedSid = URLEncoder.encode(mailToken, "UTF-8")
                val listConn = (URL("https://api.guerrillamail.com/ajax.php?f=check_email&seq=0&sid_token=$encodedSid").openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 8000
                    readTimeout = 8000
                    setRequestProperty("Accept", "application/json")
                }
                if (listConn.responseCode == 200) {
                    val raw = listConn.inputStream.bufferedReader().use { it.readText() }
                    val json = JSONObject(raw)
                    val arr = json.optJSONArray("list")
                    if (arr != null && arr.length() > 0) {
                        val limit = minOf(arr.length(), 5)
                        for (i in 0 until limit) {
                            val item = arr.getJSONObject(i)
                            val msgId = item.optString("mail_id", "")
                            val subject = item.optString("mail_subject", "")
                            var body = item.optString("mail_excerpt", "")
                            if (msgId.isNotEmpty()) {
                                try {
                                    val detailConn = (URL("https://api.guerrillamail.com/ajax.php?f=fetch_email&email_id=${URLEncoder.encode(msgId, "UTF-8")}&sid_token=$encodedSid").openConnection() as HttpURLConnection).apply {
                                        requestMethod = "GET"
                                        connectTimeout = 7000
                                        readTimeout = 7000
                                        setRequestProperty("Accept", "application/json")
                                    }
                                    if (detailConn.responseCode == 200) {
                                        val dRaw = detailConn.inputStream.bufferedReader().use { it.readText() }
                                        val dJson = JSONObject(dRaw)
                                        val txt = dJson.optString("mail_body", "")
                                        if (txt.isNotBlank()) body = txt
                                    }
                                    detailConn.disconnect()
                                } catch (_: Exception) {
                                }
                            }
                            val code = extractOtpFromText(subject, body)
                            if (code != null) {
                                foundOtp = code
                                foundSubject = subject
                                break
                            }
                        }
                    }
                } else {
                    errorMsg = "Guerrilla Mail respondió HTTP ${listConn.responseCode}"
                }
                listConn.disconnect()
            } catch (e: Exception) {
                errorMsg = "Sin conexión al consultar Guerrilla Mail."
            }

            runOnUiThread {
                if (!foundOtp.isNullOrEmpty()) {
                    latestOtp = foundOtp!!
                    otpButton.text = "🔑 OTP: $latestOtp"
                    showOtpResultDialog(latestOtp, foundSubject.ifEmpty { mailAddress })
                } else {
                    AlertDialog.Builder(this)
                        .setTitle("Bandeja Guerrilla Mail")
                        .setMessage(errorMsg ?: "Aún no llega ningún código OTP a:\n$mailAddress\n\nIntenta de nuevo en unos segundos.")
                        .setPositiveButton("Reintentar") { _, _ -> fetchAndShowOtpDialog(otpButton) }
                        .setNegativeButton("Cerrar", null)
                        .show()
                }
            }
        }.start()
    }

    private fun showOtpResultDialog(code: String, subtitle: String) {
        AlertDialog.Builder(this)
            .setTitle("🔑 Código OTP Detectado")
            .setMessage("$code\n\n$subtitle")
            .setPositiveButton("Copiar código") { _, _ ->
                copyTextToClipboard("CleanID OTP", code)
                Toast.makeText(this, "Código $code copiado.", Toast.LENGTH_SHORT).show()
            }
            .setNegativeButton("Cerrar", null)
            .show()
    }

    private fun confirmOrFinish() {
        if (ephemeral && !alreadyWipedOnClose) {
            wipeAndExit()
        } else {
            SessionStatsStore.recordBatchSummary(
                applicationContext,
                profileId,
                profileName,
                blockedCount.get(),
                strippedCount.get()
            )
            finish()
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            confirmOrFinish()
        }
    }

    override fun onDestroy() {
        if (ephemeral && !alreadyWipedOnClose) {
            clearLiveWebSession()
            SessionStorageManager.markPendingWipe(applicationContext, sessionSuffix)
        }
        try {
            if (::webView.isInitialized) {
                webView.stopLoading()
                (webView.parent as? ViewGroup)?.removeView(webView)
                webView.destroy()
            }
        } catch (_: Exception) {
        }
        super.onDestroy()
        // Terminate isolated browser process so the next container launch gets a fresh
        // WebView data directory suffix cleanly on Android 9+.
        Process.killProcess(Process.myPid())
    }
}
