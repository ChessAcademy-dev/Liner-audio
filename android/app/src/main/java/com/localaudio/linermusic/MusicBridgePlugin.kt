package com.localaudio.linermusic

import android.content.Intent
import android.os.Build
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "MusicBridge")
class MusicBridgePlugin : Plugin() {

    private fun dispatchServiceAction(
        action: String,
        configureIntent: (Intent.() -> Unit)? = null
    ) {
        val context = activity?.applicationContext ?: return
        val intent = Intent(context, PlaybackService::class.java).apply {
            this.action = action
            configureIntent?.invoke(this)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(intent)
        } else {
            context.startService(intent)
        }
    }

    @PluginMethod
    fun ping(call: PluginCall) {
        val ret = JSObject().apply {
            put("ok", true)
            put("platform", "android")
        }
        call.resolve(ret)
    }

    @PluginMethod
    fun loadTrack(call: PluginCall) {
        val uri = call.getString("uri")
        if (uri.isNullOrBlank()) {
            call.reject("Fehlende oder leere Track-URI.")
            return
        }
        dispatchServiceAction(PlaybackService.ACTION_LOAD_TRACK) {
            putExtra(PlaybackService.EXTRA_URI, uri)
        }
        call.resolve()
    }

    @PluginMethod
    fun play(call: PluginCall) {
        dispatchServiceAction(PlaybackService.ACTION_PLAY)
        call.resolve()
    }

    @PluginMethod
    fun pause(call: PluginCall) {
        dispatchServiceAction(PlaybackService.ACTION_PAUSE)
        call.resolve()
    }

    @PluginMethod
    fun next(call: PluginCall) {
        dispatchServiceAction(PlaybackService.ACTION_NEXT)
        call.resolve()
    }

    @PluginMethod
    fun previous(call: PluginCall) {
        dispatchServiceAction(PlaybackService.ACTION_PREVIOUS)
        call.resolve()
    }

    @PluginMethod
    fun seekTo(call: PluginCall) {
        val positionSec = call.getInt("positionSec", 0) ?: 0
        val positionMs = (positionSec.toLong() * 1000L).coerceAtLeast(0L)
        dispatchServiceAction(PlaybackService.ACTION_SEEK_TO) {
            putExtra(PlaybackService.EXTRA_POSITION_MS, positionMs)
        }
        call.resolve()
    }
}
