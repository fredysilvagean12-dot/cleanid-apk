package com.cleanid.privacy

import android.content.Context
import android.webkit.CookieManager
import android.webkit.WebStorage
import android.webkit.WebViewDatabase
import java.io.File

/**
 * Manages real per-container filesystem isolation directories created by
 * WebView.setDataDirectorySuffix("cleanid_<suffix>") and full storage wipes.
 */
object SessionStorageManager {

    private const val PREFIX = "cleanid_"
    private const val PENDING_WIPES_FILE = "cleanid_pending_wipes.txt"

    fun sanitizeSuffix(profileId: String): String {
        val clean = profileId.lowercase().replace(Regex("[^a-z0-9_]"), "").take(28)
        return if (clean.isEmpty()) "default" else clean
    }

    fun getIsolatedDirs(context: Context): List<File> {
        val dataPath = context.applicationInfo?.dataDir ?: return emptyList()
        val dataDir = File(dataPath)
        val found = mutableListOf<File>()
        val children = dataDir.listFiles() ?: return emptyList()
        for (f in children) {
            if (f.isDirectory && (f.name.startsWith("app_webview_$PREFIX") || f.name.startsWith("webview_$PREFIX"))) {
                found.add(f)
            }
        }
        // Also check cacheDir subdirectories
        val cacheChildren = context.cacheDir?.listFiles() ?: emptyArray()
        for (c in cacheChildren) {
            if (c.isDirectory && c.name.contains(PREFIX)) {
                found.add(c)
            }
        }
        return found
    }

    fun computeTotalIsolatedCacheBytes(context: Context): Long {
        var total = 0L
        getIsolatedDirs(context).forEach { total += directorySize(it) }
        context.cacheDir?.listFiles()?.forEach { f ->
            if (f.name.contains("webview", ignoreCase = true) || f.name.contains(PREFIX)) {
                total += directorySize(f)
            }
        }
        return total
    }

    fun markPendingWipe(context: Context, suffix: String) {
        try {
            val f = File(context.filesDir, PENDING_WIPES_FILE)
            f.appendText("${sanitizeSuffix(suffix)}\n", Charsets.UTF_8)
        } catch (_: Exception) {
            // Non-fatal
        }
    }

    fun flushPendingWipes(context: Context): Pair<Long, Int> {
        val f = File(context.filesDir, PENDING_WIPES_FILE)
        if (!f.exists()) return 0L to 0
        var bytesFreed = 0L
        var count = 0
        try {
            val lines = f.readLines(Charsets.UTF_8)
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .distinct()
            f.delete()
            for (suffix in lines) {
                val (freed, items) = wipeSuffixFiles(context, suffix)
                bytesFreed += freed
                count += items
            }
        } catch (_: Exception) {
            // Non-fatal
        }
        return bytesFreed to count
    }

    fun wipeSuffixFiles(context: Context, profileIdOrSuffix: String): Pair<Long, Int> {
        val suffix = sanitizeSuffix(profileIdOrSuffix)
        val dataPath = context.applicationInfo?.dataDir ?: return 0L to 0
        val dataDir = File(dataPath)
        var bytesFreed = 0L
        var itemsWiped = 0

        val candidates = listOf(
            File(dataDir, "app_webview_$PREFIX$suffix"),
            File(dataDir, "webview_$PREFIX$suffix"),
            File(context.cacheDir, "WebView_$PREFIX$suffix"),
            File(context.cacheDir, "$PREFIX$suffix")
        )
        for (dir in candidates) {
            if (dir.exists()) {
                bytesFreed += directorySize(dir)
                if (dir.deleteRecursively()) {
                    itemsWiped++
                }
            }
        }
        return bytesFreed to itemsWiped
    }

    fun wipeAllIsolatedAndGlobalWebData(context: Context): Pair<Long, Int> {
        var bytesFreed = 0L
        var itemsWiped = 0

        // Delete all isolated WebView container directories
        getIsolatedDirs(context).forEach { dir ->
            bytesFreed += directorySize(dir)
            if (dir.deleteRecursively()) {
                itemsWiped++
            }
        }

        // Delete pending wipes marker
        File(context.filesDir, PENDING_WIPES_FILE).delete()

        // Delete webview caches in cacheDir
        context.cacheDir?.listFiles()?.forEach { child ->
            val lower = child.name.lowercase()
            if (lower.contains("webview") || lower.contains("chromium") || lower.contains(PREFIX)) {
                bytesFreed += directorySize(child)
                if (child.deleteRecursively()) itemsWiped++
            }
        }

        // Clear global CookieManager / WebStorage / WebViewDatabase on current process
        try {
            val cm = CookieManager.getInstance()
            cm.removeAllCookies(null)
            cm.removeSessionCookies(null)
            cm.flush()
            itemsWiped++
        } catch (_: Exception) {
        }

        try {
            WebStorage.getInstance().deleteAllData()
            itemsWiped++
        } catch (_: Exception) {
        }

        try {
            val db = WebViewDatabase.getInstance(context)
            db.clearFormData()
            db.clearHttpAuthUsernamePassword()
            itemsWiped++
        } catch (_: Exception) {
        }

        return bytesFreed to itemsWiped
    }

    private fun directorySize(file: File): Long {
        if (!file.exists()) return 0L
        if (file.isFile) return file.length()
        var size = 0L
        val children = file.listFiles() ?: return 0L
        for (c in children) {
            size += directorySize(c)
        }
        return size
    }
}
