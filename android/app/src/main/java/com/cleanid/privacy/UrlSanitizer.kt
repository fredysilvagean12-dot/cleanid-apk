package com.cleanid.privacy

import android.net.Uri

/**
 * Strips known cross-site tracking query parameters and upgrades HTTP to HTTPS.
 */
object UrlSanitizer {

    data class Result(
        val cleanUrl: String,
        val removedParams: List<String>,
        val upgradedHttps: Boolean
    )

    private val TRACKING_PARAMS: Set<String> = setOf(
        "fbclid", "gclid", "gclsrc", "dclid", "msclkid", "ttclid", "twclid",
        "igshid", "igsh", "yclid", "wickedid", "mc_cid", "mc_eid", "_hsenc",
        "_hsmi", "hsctatracking", "mkt_tok", "oly_anon_id", "oly_enc_id",
        "rb_clickid", "s_kwcid", "vero_conv", "vero_id", "ref", "ref_src",
        "ref_url", "si", "spm", "share_id", "is_from_webapp", "sender_device",
        "sender_web_id", "enter_from", "enter_method", "_r", "feature",
        "fb_action_ids", "fb_action_types", "fb_ref", "fb_source", "epik",
        "scid", "sr_share", "wt_zmc", "__twitter_impression"
    )

    private val TRACKING_PREFIXES: List<String> = listOf(
        "utm_", "pk_", "mtm_", "matomo_", "hsa_", "ga_", "ic_"
    )

    fun sanitize(rawUrl: String): Result {
        val trimmed = rawUrl.trim()
        if (trimmed.isEmpty()) return Result(trimmed, emptyList(), false)

        val uri = try {
            Uri.parse(if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) trimmed else "https://$trimmed")
        } catch (_: Exception) {
            return Result(trimmed, emptyList(), false)
        }

        val scheme = uri.scheme?.lowercase() ?: return Result(trimmed, emptyList(), false)
        if (scheme != "http" && scheme != "https") {
            return Result(trimmed, emptyList(), false)
        }

        val upgraded = scheme == "http"
        val builder = uri.buildUpon().clearQuery()
        if (upgraded) {
            builder.scheme("https")
        }

        val removed = mutableListOf<String>()
        val paramNames = try {
            uri.queryParameterNames
        } catch (_: Exception) {
            emptySet()
        }

        for (name in paramNames) {
            val lower = name.lowercase()
            val isTracked = TRACKING_PARAMS.contains(lower) ||
                TRACKING_PREFIXES.any { lower.startsWith(it) }
            if (isTracked) {
                removed.add(name)
            } else {
                val values = uri.getQueryParameters(name)
                if (values.isEmpty()) {
                    builder.appendQueryParameter(name, "")
                } else {
                    for (v in values) {
                        builder.appendQueryParameter(name, v)
                    }
                }
            }
        }

        return Result(builder.build().toString(), removed, upgraded)
    }
}
