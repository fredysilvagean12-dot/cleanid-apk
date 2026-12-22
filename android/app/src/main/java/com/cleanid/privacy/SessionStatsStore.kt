package com.cleanid.privacy

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

/**
 * Cross-process safe JSON telemetry store (atomic temp-file rename) shared
 * between the main CleanID process and the isolated :cleanid_browser process.
 * Stores 100% locally in filesDir; never sends data anywhere.
 */
object SessionStatsStore {

    private const val FILE_NAME = "cleanid_session_stats.json"
    private const val MAX_EVENTS = 60
    private const val MAX_DOMAINS = 40
    private val lock = Any()

    private fun statsFile(context: Context): File = File(context.filesDir, FILE_NAME)

    private fun readRawLocked(context: Context): JSONObject {
        val file = statsFile(context)
        if (!file.exists()) return emptyJson()
        return try {
            JSONObject(file.readText(Charsets.UTF_8))
        } catch (_: Exception) {
            emptyJson()
        }
    }

    private fun emptyJson(): JSONObject = JSONObject().apply {
        put("trackersBlocked", 0L)
        put("paramsStripped", 0L)
        put("bytesWiped", 0L)
        put("sessionsLaunched", 0L)
        put("recentEvents", JSONArray())
        put("blockedDomains", JSONObject())
    }

    private fun writeRawLocked(context: Context, json: JSONObject) {
        try {
            val target = statsFile(context)
            val tmp = File(context.filesDir, "$FILE_NAME.tmp")
            tmp.writeText(json.toString(), Charsets.UTF_8)
            if (!tmp.renameTo(target)) {
                target.writeText(json.toString(), Charsets.UTF_8)
                tmp.delete()
            }
        } catch (_: Exception) {
            // Non-fatal local audit write failure
        }
    }

    fun recordSessionLaunch(context: Context, profileId: String, profileName: String, url: String) {
        synchronized(lock) {
            val root = readRawLocked(context)
            root.put("sessionsLaunched", root.optLong("sessionsLaunched", 0L) + 1L)
            prependEvent(root, "session_started", "Sesión aislada: $profileName", url, profileId)
            writeRawLocked(context, root)
        }
    }

    fun recordTrackerBlocked(context: Context, domain: String, count: Int = 1) {
        synchronized(lock) {
            val root = readRawLocked(context)
            root.put("trackersBlocked", root.optLong("trackersBlocked", 0L) + count.toLong())

            val domains = root.optJSONObject("blockedDomains") ?: JSONObject()
            val entry = domains.optJSONObject(domain) ?: JSONObject()
            entry.put("count", entry.optLong("count", 0L) + count.toLong())
            entry.put("lastSeen", System.currentTimeMillis())
            domains.put(domain, entry)

            // Trim domains map if too large
            if (domains.length() > MAX_DOMAINS) {
                val keys = domains.keys().asSequence().toList()
                val sorted = keys.sortedByDescending { domains.optJSONObject(it)?.optLong("count", 0L) ?: 0L }
                val trimmed = JSONObject()
                sorted.take(MAX_DOMAINS).forEach { k -> trimmed.put(k, domains.get(k)) }
                root.put("blockedDomains", trimmed)
            } else {
                root.put("blockedDomains", domains)
            }
            writeRawLocked(context, root)
        }
    }

    fun recordParamsStripped(context: Context, count: Int, host: String) {
        if (count <= 0) return
        synchronized(lock) {
            val root = readRawLocked(context)
            root.put("paramsStripped", root.optLong("paramsStripped", 0L) + count.toLong())
            prependEvent(root, "param_stripped", "$count parámetro(s) quitados", host, null)
            writeRawLocked(context, root)
        }
    }

    fun recordWipe(context: Context, bytesFreed: Long, title: String, detail: String, profileId: String? = null) {
        synchronized(lock) {
            val root = readRawLocked(context)
            root.put("bytesWiped", root.optLong("bytesWiped", 0L) + bytesFreed.coerceAtLeast(0L))
            prependEvent(root, if (profileId == null) "all_wiped" else "session_wiped", title, detail, profileId)
            writeRawLocked(context, root)
        }
    }

    fun recordBatchSummary(
        context: Context,
        profileId: String,
        profileName: String,
        blockedInSession: Int,
        paramsInSession: Int
    ) {
        if (blockedInSession <= 0 && paramsInSession <= 0) return
        synchronized(lock) {
            val root = readRawLocked(context)
            prependEvent(
                root,
                "tracker_blocked",
                "Resumen: $profileName",
                "$blockedInSession rastreadores bloqueados · $paramsInSession parámetros limpiados",
                profileId
            )
            writeRawLocked(context, root)
        }
    }

    fun readSnapshot(context: Context): JSONObject {
        synchronized(lock) {
            val root = readRawLocked(context)
            val result = JSONObject()
            result.put("trackersBlocked", root.optLong("trackersBlocked", 0L))
            result.put("paramsStripped", root.optLong("paramsStripped", 0L))
            result.put("bytesWiped", root.optLong("bytesWiped", 0L))
            result.put("sessionsLaunched", root.optLong("sessionsLaunched", 0L))
            result.put("recentEvents", root.optJSONArray("recentEvents") ?: JSONArray())

            val domainsObj = root.optJSONObject("blockedDomains") ?: JSONObject()
            val sampleList = mutableListOf<JSONObject>()
            val iter = domainsObj.keys()
            while (iter.hasNext()) {
                val key = iter.next()
                val obj = domainsObj.optJSONObject(key) ?: continue
                sampleList.add(
                    JSONObject().apply {
                        put("domain", key)
                        put("count", obj.optLong("count", 0L))
                        put("lastSeen", obj.optLong("lastSeen", 0L))
                    }
                )
            }
            sampleList.sortByDescending { it.optLong("count", 0L) }
            val sampleArr = JSONArray()
            sampleList.take(15).forEach { sampleArr.put(it) }
            result.put("blockedDomainsSample", sampleArr)
            return result
        }
    }

    private fun prependEvent(
        root: JSONObject,
        type: String,
        title: String,
        detail: String,
        profileId: String?
    ) {
        val current = root.optJSONArray("recentEvents") ?: JSONArray()
        val next = JSONArray()
        next.put(JSONObject().apply {
            put("id", "nat_${System.currentTimeMillis()}_${UUID.randomUUID().toString().take(6)}")
            put("timestamp", System.currentTimeMillis())
            put("type", type)
            put("title", title)
            put("detail", detail)
            if (!profileId.isNullOrEmpty()) put("profileId", profileId)
        })
        val limit = (MAX_EVENTS - 1).coerceAtMost(current.length())
        for (i in 0 until limit) {
            next.put(current.get(i))
        }
        root.put("recentEvents", next)
    }
}
