package com.localaudio.linermusic

import android.content.Intent
import androidx.annotation.OptIn
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService

class PlaybackService : MediaSessionService() {

    private var player: ExoPlayer? = null
    private var mediaSession: MediaSession? = null

    @OptIn(UnstableApi::class)
    override fun onCreate() {
        super.onCreate()

        val exoPlayer = ExoPlayer.Builder(this)
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                    .setUsage(C.USAGE_MEDIA)
                    .build(),
                true
            )
            .setHandleAudioBecomingNoisy(true)
            .build()

        player = exoPlayer
        mediaSession = MediaSession.Builder(this, exoPlayer).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? {
        return mediaSession
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        super.onStartCommand(intent, flags, startId)
        val currentPlayer = player ?: return START_STICKY

        when (intent?.action) {
            ACTION_LOAD_TRACK -> {
                val uri = intent.getStringExtra(EXTRA_URI)
                if (!uri.isNullOrBlank()) {
                    currentPlayer.setMediaItem(MediaItem.fromUri(uri))
                    currentPlayer.prepare()
                }
            }
            ACTION_PLAY -> {
                if (!currentPlayer.isPlaying) {
                    if (currentPlayer.playbackState == ExoPlayer.STATE_IDLE) {
                        currentPlayer.prepare()
                    }
                    currentPlayer.play()
                }
            }
            ACTION_PAUSE -> {
                if (currentPlayer.isPlaying) {
                    currentPlayer.pause()
                }
            }
            ACTION_NEXT -> {
                if (currentPlayer.hasNextMediaItem()) {
                    currentPlayer.seekToNextMediaItem()
                }
            }
            ACTION_PREVIOUS -> {
                if (currentPlayer.hasPreviousMediaItem()) {
                    currentPlayer.seekToPreviousMediaItem()
                } else {
                    currentPlayer.seekTo(0L)
                }
            }
            ACTION_SEEK_TO -> {
                val positionMs = intent.getLongExtra(EXTRA_POSITION_MS, 0L).coerceAtLeast(0L)
                currentPlayer.seekTo(positionMs)
            }
        }

        return START_STICKY
    }

    override fun onDestroy() {
        mediaSession?.run {
            player.release()
            release()
        }
        mediaSession = null
        player = null
        super.onDestroy()
    }

    companion object {
        const val ACTION_LOAD_TRACK = "com.localaudio.linermusic.action.LOAD_TRACK"
        const val ACTION_PLAY = "com.localaudio.linermusic.action.PLAY"
        const val ACTION_PAUSE = "com.localaudio.linermusic.action.PAUSE"
        const val ACTION_NEXT = "com.localaudio.linermusic.action.NEXT"
        const val ACTION_PREVIOUS = "com.localaudio.linermusic.action.PREVIOUS"
        const val ACTION_SEEK_TO = "com.localaudio.linermusic.action.SEEK_TO"

        const val EXTRA_URI = "extra_uri"
        const val EXTRA_POSITION_MS = "extra_position_ms"
    }
}
