package com.cleanid.app

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.webkit.WebView
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.Locale
import java.util.TimeZone

/**
 * Custom Capacitor plugin bridging CleanID UI to native Android privacy controls,
 * isolated multi-process WebView sessions, filesystem storage wipe and system diagnostics.
 */
@CapacitorPlugin(name = "CleanIdPrivacy")
class CleanIdPrivacyPlugin : Plugin() {

    @PluginMethod
    fun getEnvironmentStatus(call: PluginCall) {
        val ctx = context
        val (networkType, isVpnActive, privateDnsActive, privateDnsServer) = inspectNetwork(ctx)
        val webViewVersion = try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                WebView.getCurrentWebViewPackage()?.versionName ?: "Desconocida"
            } else {
                "WebView del sistema"
            }
        } catch (_: Exception) {
            "WebView del sistema"
        }

        val cacheBytes = SessionStorageManager.computeTotalIsolatedCacheBytes(ctx)
        val isolatedDirsCount = SessionStorageManager.getIsolatedDirs(ctx).size

        val ret = JSObject().apply {
            put("isNative", true)
            put("platform", "android")
            put("androidVersion", Build.VERSION.RELEASE ?: "")
            put("apiLevel", Build.VERSION.SDK_INT)
            put("networkType", networkType)
            put("isVpnActive", isVpnActive)
            put("privateDnsActive", privateDnsActive)
            put("privateDnsServer", privateDnsServer)
            put("locale", Locale.getDefault().toLanguageTag())
            put("timezone", TimeZone.getDefault().id)
            put("webViewVersion", webViewVersion)
            put("supportsMultiProcess", Build.VERSION.SDK_INT >= Build.VERSION_CODES.P)
            put("cacheBytes", cacheBytes)
            put("isolatedDirsCount", isolatedDirsCount)
            put("activeSessionSuffix", "cleanid_multi")
            put("screenDensity", ctx.resources.displayMetrics.density.toDouble())
        }
        call.resolve(ret)
    }

    @PluginMethod
    fun getSessionStats(call: PluginCall) {
        // Flush any completed ephemeral session directories before reporting stats
        val (freed, _) = SessionStorageManager.flushPendingWipes(context)
        if (freed > 0L) {
            SessionStatsStore.recordWipe(
                context,
                freed,
                "Limpieza automática completada",
                "${freed / 1024} KB eliminados tras cerrar contenedor efímero.",
                null
            )
        }

        val snapshot = SessionStatsStore.readSnapshot(context)
        call.resolve(JSObject(snapshot.toString()))
    }

    @PluginMethod
    fun launchIsolatedBrowser(call: PluginCall) {
        val url = call.getString("url") ?: "https://duckduckgo.com/"
        val profileId = call.getString("profileId") ?: "default"
        val profileName = call.getString("profileName") ?: "Sesión Limpia"
        val userAgent = call.getString("userAgent") ?: ""
        val blockTrackers = call.getBoolean("blockTrackers", true) ?: true
        val blockThirdPartyCookies = call.getBoolean("blockThirdPartyCookies", true) ?: true
        val stripUrlParams = call.getBoolean("stripUrlParams", true) ?: true
        val sendDntGpc = call.getBoolean("sendDntGpc", true) ?: true
        val disableGeolocation = call.getBoolean("disableGeolocation", true) ?: true
        val reduceWebRtc = call.getBoolean("reduceWebRtc", true) ?: true
        val shieldLevel = call.getString("shieldLevel") ?: "balanced"
        val enableJavascript = call.getBoolean("enableJavascript", true) ?: true
        val ephemeral = call.getBoolean("ephemeral", true) ?: true
        val cleanBeforeLaunch = call.getBoolean("cleanBeforeLaunch", true) ?: true
        val mailAddress = call.getString("mailAddress") ?: ""
        val mailToken = call.getString("mailToken") ?: ""
        val latestOtp = call.getString("latestOtp") ?: ""

        val customArr = call.getArray("customBlockedDomains", JSArray())
        val customDomains = arrayListOf<String>()
        if (customArr != null) {
            for (i in 0 until customArr.length()) {
                val d = customArr.optString(i, "")
                if (d.isNotBlank()) customDomains.add(d)
            }
        }

        // Flush pending ephemeral wipe directories and optionally wipe target profile before launch
        SessionStorageManager.flushPendingWipes(context)
        val suffix = SessionStorageManager.sanitizeSuffix(profileId)
        if (cleanBeforeLaunch) {
            SessionStorageManager.wipeSuffixFiles(context, suffix)
        }

        val intent = Intent(context, CleanSessionActivity::class.java).apply {
            putExtra(CleanSessionActivity.EXTRA_URL, url)
            putExtra(CleanSessionActivity.EXTRA_PROFILE_ID, profileId)
            putExtra(CleanSessionActivity.EXTRA_PROFILE_NAME, profileName)
            putExtra(CleanSessionActivity.EXTRA_USER_AGENT, userAgent)
            putExtra(CleanSessionActivity.EXTRA_BLOCK_TRACKERS, blockTrackers)
            putExtra(CleanSessionActivity.EXTRA_BLOCK_THIRD_PARTY_COOKIES, blockThirdPartyCookies)
            putExtra(CleanSessionActivity.EXTRA_STRIP_URL_PARAMS, stripUrlParams)
            putExtra(CleanSessionActivity.EXTRA_SEND_DNT_GPC, sendDntGpc)
            putExtra(CleanSessionActivity.EXTRA_DISABLE_GEOLOCATION, disableGeolocation)
            putExtra(CleanSessionActivity.EXTRA_REDUCE_WEBRTC, reduceWebRtc)
            putExtra(CleanSessionActivity.EXTRA_STRICT_SHIELD, shieldLevel == "strict")
            putExtra(CleanSessionActivity.EXTRA_ENABLE_JS, enableJavascript)
            putExtra(CleanSessionActivity.EXTRA_EPHEMERAL, ephemeral)
            putExtra(CleanSessionActivity.EXTRA_CLEAN_BEFORE_LAUNCH, cleanBeforeLaunch)
            putExtra(CleanSessionActivity.EXTRA_MAIL_ADDRESS, mailAddress)
            putExtra(CleanSessionActivity.EXTRA_MAIL_TOKEN, mailToken)
            putExtra(CleanSessionActivity.EXTRA_LATEST_OTP, latestOtp)
            putStringArrayListExtra(CleanSessionActivity.EXTRA_CUSTOM_DOMAINS, customDomains)
        }

        val currentActivity = activity
        if (currentActivity == null) {
            call.reject("Actividad no disponible")
            return
        }

        currentActivity.runOnUiThread {
            try {
                currentActivity.startActivity(intent)
                val res = JSObject().apply {
                    put("launched", true)
                    put("sessionSuffix", "cleanid_$suffix")
                }
                call.resolve(res)
            } catch (e: Exception) {
                call.reject("No se pudo abrir el contenedor aislado: ${e.message}")
            }
        }
    }

    @PluginMethod
    fun wipeSessionData(call: PluginCall) {
        val profileId = call.getString("profileId") ?: "default"
        val (freed, items) = SessionStorageManager.wipeSuffixFiles(context, profileId)
        val suffix = SessionStorageManager.sanitizeSuffix(profileId)
        SessionStatsStore.recordWipe(
            context,
            freed,
            "Perfil purgado",
            "Contenedor cleanid_$suffix limpio ($items elementos, ${freed / 1024} KB).",
            profileId
        )
        call.resolve(
            JSObject().apply {
                put("success", true)
                put("bytesFreed", freed)
                put("itemsWiped", items)
                put(
                    "message",
                    if (items > 0) "Contenedor cleanid_$suffix purgado (${freed / 1024} KB liberados)."
                    else "Contenedor cleanid_$suffix ya estaba limpio."
                )
            }
        )
    }

    @PluginMethod
    fun wipeAllData(call: PluginCall) {
        val (freed, items) = SessionStorageManager.wipeAllIsolatedAndGlobalWebData(context)
        SessionStatsStore.recordWipe(
            context,
            freed,
            "Purga total ejecutada",
            "$items ubicaciones limpiadas (${freed / 1024} KB liberados).",
            null
        )
        call.resolve(
            JSObject().apply {
                put("success", true)
                put("bytesFreed", freed)
                put("itemsWiped", items)
                put("message", "Purga total completada: $items almacenes limpios (${freed / 1024} KB).")
            }
        )
    }

    @PluginMethod
    fun openSystemSettings(call: PluginCall) {
        val target = call.getString("target") ?: "network"
        val intent = when (target) {
            "vpn" -> Intent(Settings.ACTION_VPN_SETTINGS)
            "dns" -> Intent(Settings.ACTION_WIRELESS_SETTINGS)
            "location" -> Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)
            "app_info" -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", context.packageName, null)
            }
            else -> Intent(Settings.ACTION_WIFI_SETTINGS)
        }.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

        return try {
            context.startActivity(intent)
            call.resolve(JSObject().apply { put("opened", true) })
        } catch (_: Exception) {
            call.resolve(JSObject().apply { put("opened", false) })
        }
    }

    @PluginMethod
    fun stripTrackingParams(call: PluginCall) {
        val raw = call.getString("url") ?: ""
        val sanitized = UrlSanitizer.sanitize(raw)
        val removed = JSArray()
        sanitized.removedParams.forEach { removed.put(it) }
        call.resolve(
            JSObject().apply {
                put("cleanUrl", sanitized.cleanUrl)
                put("removedParams", removed)
            }
        )
    }

    private data class NetworkInfo(
        val type: String,
        val isVpn: Boolean,
        val privateDnsActive: Boolean,
        val privateDnsServer: String
    )

    private fun inspectNetwork(ctx: Context): NetworkInfo {
        return try {
            val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val network = cm.activeNetwork ?: return NetworkInfo("NONE", false, false, "")
            val caps = cm.getNetworkCapabilities(network)
                ?: return NetworkInfo("NONE", false, false, "")

            val isVpn = caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)
            val type = when {
                isVpn -> "VPN"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "CELLULAR"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "WIFI"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "ETHERNET"
                else -> "UNKNOWN"
            }

            var privateDnsActive = false
            var privateDnsServer = ""
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                val linkProps = cm.getLinkProperties(network)
                if (linkProps != null) {
                    privateDnsActive = linkProps.isPrivateDnsActive
                    privateDnsServer = linkProps.privateDnsServerName ?: ""
                }
            }

            NetworkInfo(type, isVpn, privateDnsActive, privateDnsServer)
        } catch (_: Exception) {
            NetworkInfo("UNKNOWN", false, false, "")
        }
    }
}
