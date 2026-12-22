package com.cleanid.privacy

import android.net.Uri

/**
 * High-precision local tracker, analytics, pixel and telemetry blocker.
 * Targets advertising/tracking endpoints while preserving core login/signup
 * functionality on TikTok, Instagram, Facebook, X, Discord and Reddit.
 */
object TrackerBlocker {

    private val CORE_TRACKER_DOMAINS: Set<String> = setOf(
        // Google Analytics / Ads / Tag Manager
        "google-analytics.com",
        "ssl.google-analytics.com",
        "region1.google-analytics.com",
        "analytics.google.com",
        "googletagmanager.com",
        "googletagservices.com",
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "adservice.google.com",
        "pagead2.googlesyndication.com",
        "fundingchoicesmessages.google.com",

        // Meta / Facebook / Instagram pixels & telemetry
        "pixel.facebook.com",
        "an.facebook.com",
        "analytics.facebook.com",
        "tr.facebook.com",
        "graph.instagram.com",

        // TikTok analytics & ad telemetry
        "analytics.tiktok.com",
        "analytics-sg.tiktok.com",
        "analytics-va.tiktok.com",
        "log-va.tiktokv.com",
        "log.tiktokv.com",
        "mon.tiktokv.com",
        "mon-va.tiktokv.com",
        "ads.tiktok.com",
        "business-api.tiktok.com",
        "mcs-va.tiktokv.com",
        "mssdk-va.tiktokv.com",

        // X (Twitter) ads & tracking pixels
        "ads-twitter.com",
        "ads-api.twitter.com",
        "analytics.twitter.com",
        "static.ads-twitter.com",
        "t.co",
        "analytics.x.com",
        "ads-api.x.com",

        // Reddit tracking
        "events.reddit.com",
        "alb.reddit.com",
        "pixel.reddit.com",
        "ads.reddit.com",

        // Mobile attribution & cross-app linking
        "appsflyer.com",
        "appsflyersdk.com",
        "adjust.com",
        "branch.io",
        "app.link",
        "kochava.com",
        "singular.net",
        "tenjin.com",
        "tapjoy.com",
        "unityads.unity3d.com",

        // Analytics / session replay / telemetry SDKs
        "mixpanel.com",
        "api.mixpanel.com",
        "segment.io",
        "segment.com",
        "cdn.segment.com",
        "api.segment.io",
        "amplitude.com",
        "api.amplitude.com",
        "api2.amplitude.com",
        "hotjar.com",
        "static.hotjar.com",
        "fullstory.com",
        "rs.fullstory.com",
        "mouseflow.com",
        "clarity.ms",
        "heap.io",
        "heapanalytics.com",
        "sentry.io",
        "ingest.sentry.io",
        "browser-intake-datadoghq.com",
        "logs.browser-intake-datadoghq.com",
        "newrelic.com",
        "nr-data.net",
        "bugsnag.com",
        "rollbar.com",
        "intercom.io",
        "widget.intercom.io",
        "onesignal.com",
        "braze.com",
        "mparticle.com",
        "stats.wp.com",
        "pixel.wp.com",

        // Ad networks & data brokers
        "criteo.com",
        "criteo.net",
        "taboola.com",
        "outbrain.com",
        "scorecardresearch.com",
        "quantserve.com",
        "quantcount.com",
        "rubiconproject.com",
        "pubmatic.com",
        "openx.net",
        "casalemedia.com",
        "adnxs.com",
        "adsrvr.org",
        "demdex.net",
        "omtrdc.net",
        "bluekai.com",
        "krxd.net",
        "exelator.com",
        "rlcdn.com",
        "sharethrough.com",
        "indexww.com",
        "triplelift.com",
        "bidswitch.net",
        "mathtag.com",
        "serving-sys.com",
        "advertising.com",
        "bing.com/action",
        "bat.bing.com",
        "snap.licdn.com",
        "px.ads.linkedin.com",
        "ct.pinterest.com",
        "sc-static.net",
        "tr.snapchat.com",
        "amazon-adsystem.com",
        "fls-na.amazon.com",
        "yahoo.com/collect",
        "analytics.yahoo.com",
        "yieldmo.com",
        "teads.tv",
        "mgid.com",
        "revcontent.com",
        "zedo.com",
        "chartbeat.com",
        "chartbeat.net",
        "parsely.com",
        "crazyegg.com",
        "optimizely.com",
        "vwo.com",
        "fingerprintjs.com",
        "fpjs.io",
        "openfpcdn.io"
    )

    private val STRICT_EXTRA_PATHS: List<String> = listOf(
        "/signals/config",
        "/fbevents.js",
        "/tr/?id=",
        "/collect?",
        "/g/collect",
        "/pixel.gif",
        "/analytics.js",
        "/gtag/js",
        "/telemetry",
        "/events/track"
    )

    private val STRICT_EXTRA_DOMAINS: Set<String> = setOf(
        "connect.facebook.net",
        "graph.facebook.com",
        "log.byteoversea.com",
        "rtlog.byteoversea.com",
        "i.instagram.com/api/v1/loom"
    )

    fun shouldBlock(
        requestUrl: String,
        mainFrameHost: String,
        strict: Boolean,
        customDomains: Set<String>
    ): String? {
        val uri = try {
            Uri.parse(requestUrl)
        } catch (_: Exception) {
            return null
        }

        val host = (uri.host ?: return null).lowercase()
        val path = (uri.path ?: "").lowercase()
        val query = (uri.query ?: "").lowercase()

        // Never block main-frame navigation host itself
        if (mainFrameHost.isNotEmpty() && host == mainFrameHost.lowercase()) {
            return null
        }

        // User custom blocklist always takes precedence
        for (custom in customDomains) {
            val clean = custom.trim().lowercase()
            if (clean.isNotEmpty() && (host == clean || host.endsWith(".$clean"))) {
                return host
            }
        }

        // Core tracker domain matching
        for (blocked in CORE_TRACKER_DOMAINS) {
            if (blocked.contains('/')) {
                val combined = "$host$path"
                if (combined.contains(blocked)) return blocked
            } else if (host == blocked || host.endsWith(".$blocked")) {
                return host
            }
        }

        // Path-level Meta pixel & Google Analytics checks (safe in balanced mode)
        if (host.contains("facebook.net") && (path.contains("fbevents") || path.contains("/signals/"))) {
            return "$host/signals"
        }
        if (path.endsWith("/fbevents.js") || path.endsWith("/gtm.js")) {
            return host
        }

        // Extra rules only in strict mode
        if (strict) {
            for (extra in STRICT_EXTRA_DOMAINS) {
                if (extra.contains('/')) {
                    if ("$host$path".contains(extra)) return extra
                } else if (host == extra || host.endsWith(".$extra")) {
                    return host
                }
            }
            val fullPathQuery = if (query.isNotEmpty()) "$path?$query" else path
            for (sig in STRICT_EXTRA_PATHS) {
                if (fullPathQuery.contains(sig)) return host
            }
        }

        return null
    }
}
