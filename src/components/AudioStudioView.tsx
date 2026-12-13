import { useState } from "react";
import {
  applyEqualizerPreset,
  EQ_BAND_FREQUENCIES,
  setEqualizerBandGain
} from "../equalizer/equalizerPresets";
import {
  applySlowedReverbPreset,
  updateSlowedReverbParam
} from "../effects/slowedReverbEngine";
import {
  applyAudioLabPreset,
  resolveEffectiveAudioConfig
} from "../audio/audioLabEngine";
import type {
  AudioLabPresetId,
  AudioLabState,
  EqualizerPresetId,
  EqualizerState,
  PerTrackTuning,
  SlowedReverbPresetId,
  SlowedReverbState,
  TrackItem
} from "../types/player";

interface AudioStudioViewProps {
  currentTrack: TrackItem | null;
  equalizer: EqualizerState;
  slowedReverb: SlowedReverbState;
  audioLab: AudioLabState;
  perTrackTunings: Record<string, PerTrackTuning>;
  onChangeEqualizer: (next: EqualizerState) => void;
  onChangeSlowedReverb: (next: SlowedReverbState) => void;
  onChangeAudioLab: (next: AudioLabState) => void;
  onSaveTrackTuning: (trackId: string, tuning: PerTrackTuning) => void;
  onResetTrackTuning: (trackId: string) => void;
}

type AudioTab = "eq" | "slowed" | "lab" | "per-track";

const EQ_PRESET_LABELS: Array<{ id: EqualizerPresetId; label: string }> = [
  { id: "hi-fi", label: "Hi-Fi" },
  { id: "clarity", label: "Clarity" },
  { id: "warmth", label: "Warmth" },
  { id: "smooth", label: "Smooth" },
  { id: "night", label: "Night" },
  { id: "bass-boost", label: "Bass Boost" },
  { id: "custom", label: "Custom" }
];

const SR_PRESET_LABELS: Array<{ id: SlowedReverbPresetId; label: string }> = [
  { id: "light-slowed", label: "Light Slowed" },
  { id: "deep-slowed", label: "Deep Slowed" },
  { id: "soft-reverb", label: "Soft Reverb" },
  { id: "dreamy", label: "Dreamy" },
  { id: "ambient", label: "Ambient" },
  { id: "custom", label: "Custom" }
];

const LAB_PRESET_LABELS: Array<{ id: AudioLabPresetId; label: string }> = [
  { id: "balanced", label: "Balanced" },
  { id: "wide", label: "Wide" },
  { id: "deep-bass", label: "Deep Bass" },
  { id: "soft", label: "Soft" },
  { id: "night", label: "Night" },
  { id: "custom", label: "Custom" }
];

function formatFreq(hz: number): string {
  return hz >= 1000 ? `${(hz / 1000).toFixed(1).replace(".0", "")} kHz` : `${hz} Hz`;
}

export function AudioStudioView({
  currentTrack,
  equalizer,
  slowedReverb,
  audioLab,
  perTrackTunings,
  onChangeEqualizer,
  onChangeSlowedReverb,
  onChangeAudioLab,
  onSaveTrackTuning,
  onResetTrackTuning
}: AudioStudioViewProps) {
  const [tab, setTab] = useState<AudioTab>("eq");
  const [trackTrimDb, setTrackTrimDb] = useState<number>(0);

  const effective = resolveEffectiveAudioConfig(
    equalizer,
    slowedReverb,
    audioLab,
    currentTrack?.id ?? null,
    perTrackTunings
  );

  return (
    <section className="panel" aria-label="Audio Studio">
      <div className="library-header">
        <div>
          <h2>Audio Studio (Phase 5)</h2>
          <p className="muted">
            Aktive Rate: {effective.effectivePlaybackRate.toFixed(2)}x · Gain:{" "}
            {effective.effectiveGain.toFixed(2)}x
            {effective.hasPerTrackOverride ? " · Per-Track aktiv" : ""}
          </p>
        </div>
      </div>

      <div className="audio-tabs" role="tablist" aria-label="Audio-Bereiche">
        <button
          type="button"
          className={`sub-tab-btn ${tab === "eq" ? "is-active" : ""}`}
          onClick={() => setTab("eq")}
        >
          Equalizer
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${tab === "slowed" ? "is-active" : ""}`}
          onClick={() => setTab("slowed")}
        >
          Slowed + Reverb
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${tab === "lab" ? "is-active" : ""}`}
          onClick={() => setTab("lab")}
        >
          Audio Lab
        </button>
        <button
          type="button"
          className={`sub-tab-btn ${tab === "per-track" ? "is-active" : ""}`}
          onClick={() => setTab("per-track")}
        >
          Per-Track Tuning
        </button>
      </div>

      {tab === "eq" && (
        <div className="audio-section">
          <div className="queue-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={equalizer.enabled}
                onChange={(e) =>
                  onChangeEqualizer({ ...equalizer, enabled: e.target.checked })
                }
              />
              <span>Equalizer aktiv</span>
            </label>
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => onChangeEqualizer(applyEqualizerPreset(equalizer, "hi-fi"))}
            >
              Zurücksetzen
            </button>
          </div>

          <div className="home-actions">
            {EQ_PRESET_LABELS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`mini-chip-btn ${equalizer.preset === p.id ? "is-selected" : ""}`}
                onClick={() => onChangeEqualizer(applyEqualizerPreset(equalizer, p.id))}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="eq-bands">
            {equalizer.bandsDb.map((gain, idx) => (
              <div key={EQ_BAND_FREQUENCIES[idx]} className="eq-band-row">
                <span className="eq-freq">{formatFreq(EQ_BAND_FREQUENCIES[idx])}</span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={gain}
                  aria-label={`${formatFreq(EQ_BAND_FREQUENCIES[idx])} Gain`}
                  onChange={(e) =>
                    onChangeEqualizer(
                      setEqualizerBandGain(equalizer, idx, Number(e.target.value))
                    )
                  }
                />
                <span className="eq-val">
                  {gain > 0 ? `+${gain}` : gain} dB
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "slowed" && (
        <div className="audio-section">
          <div className="queue-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={slowedReverb.enabled}
                onChange={(e) =>
                  onChangeSlowedReverb({
                    ...slowedReverb,
                    enabled: e.target.checked
                  })
                }
              />
              <span>Slowed + Reverb aktiv</span>
            </label>
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() =>
                onChangeSlowedReverb(
                  applySlowedReverbPreset(slowedReverb, "light-slowed")
                )
              }
            >
              Zurücksetzen
            </button>
          </div>

          <div className="home-actions">
            {SR_PRESET_LABELS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`mini-chip-btn ${slowedReverb.preset === p.id ? "is-selected" : ""}`}
                onClick={() =>
                  onChangeSlowedReverb(applySlowedReverbPreset(slowedReverb, p.id))
                }
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="slider-grid">
            <label className="slider-item">
              <span>Geschwindigkeit ({slowedReverb.playbackRate.toFixed(2)}x)</span>
              <input
                type="range"
                min={0.5}
                max={1.25}
                step={0.01}
                value={slowedReverb.playbackRate}
                onChange={(e) =>
                  onChangeSlowedReverb(
                    updateSlowedReverbParam(slowedReverb, {
                      playbackRate: Number(e.target.value)
                    })
                  )
                }
              />
            </label>

            <label className="slider-item">
              <span>Pitch ({slowedReverb.pitchSemitones} Halbtöne)</span>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.5}
                value={slowedReverb.pitchSemitones}
                onChange={(e) =>
                  onChangeSlowedReverb(
                    updateSlowedReverbParam(slowedReverb, {
                      pitchSemitones: Number(e.target.value)
                    })
                  )
                }
              />
            </label>

            <label className="slider-item">
              <span>Raumgröße ({Math.round(slowedReverb.roomSize * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={slowedReverb.roomSize}
                onChange={(e) =>
                  onChangeSlowedReverb(
                    updateSlowedReverbParam(slowedReverb, {
                      roomSize: Number(e.target.value)
                    })
                  )
                }
              />
            </label>

            <label className="slider-item">
              <span>Reverb-Stärke ({Math.round(slowedReverb.reverbStrength * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={slowedReverb.reverbStrength}
                onChange={(e) =>
                  onChangeSlowedReverb(
                    updateSlowedReverbParam(slowedReverb, {
                      reverbStrength: Number(e.target.value)
                    })
                  )
                }
              />
            </label>

            <label className="slider-item">
              <span>Decay ({slowedReverb.decaySec.toFixed(1)} s)</span>
              <input
                type="range"
                min={0.4}
                max={8.0}
                step={0.2}
                value={slowedReverb.decaySec}
                onChange={(e) =>
                  onChangeSlowedReverb(
                    updateSlowedReverbParam(slowedReverb, {
                      decaySec: Number(e.target.value)
                    })
                  )
                }
              />
            </label>

            <label className="slider-item">
              <span>Wet/Dry-Mix ({Math.round(slowedReverb.wetDryMix * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={slowedReverb.wetDryMix}
                onChange={(e) =>
                  onChangeSlowedReverb(
                    updateSlowedReverbParam(slowedReverb, {
                      wetDryMix: Number(e.target.value)
                    })
                  )
                }
              />
            </label>
          </div>
        </div>
      )}

      {tab === "lab" && (
        <div className="audio-section">
          <div className="queue-header">
            <span className="track-sub">Presets:</span>
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => onChangeAudioLab(applyAudioLabPreset("balanced", audioLab))}
            >
              Balanced
            </button>
          </div>

          <div className="home-actions">
            {LAB_PRESET_LABELS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`mini-chip-btn ${audioLab.preset === p.id ? "is-selected" : ""}`}
                onClick={() => onChangeAudioLab(applyAudioLabPreset(p.id, audioLab))}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="slider-grid">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={audioLab.stereoWidthEnabled}
                onChange={(e) =>
                  onChangeAudioLab({
                    ...audioLab,
                    preset: "custom",
                    stereoWidthEnabled: e.target.checked
                  })
                }
              />
              <span>Stereo Width ({audioLab.stereoWidth.toFixed(2)}x)</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={1.6}
              step={0.05}
              value={audioLab.stereoWidth}
              onChange={(e) =>
                onChangeAudioLab({
                  ...audioLab,
                  preset: "custom",
                  stereoWidth: Number(e.target.value)
                })
              }
            />

            <label className="toggle-label">
              <input
                type="checkbox"
                checked={audioLab.balanceEnabled}
                onChange={(e) =>
                  onChangeAudioLab({
                    ...audioLab,
                    preset: "custom",
                    balanceEnabled: e.target.checked
                  })
                }
              />
              <span>Balance ({audioLab.balance.toFixed(1)})</span>
            </label>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.1}
              value={audioLab.balance}
              onChange={(e) =>
                onChangeAudioLab({
                  ...audioLab,
                  preset: "custom",
                  balance: Number(e.target.value)
                })
              }
            />

            <label className="toggle-label">
              <input
                type="checkbox"
                checked={audioLab.bassEnhancementEnabled}
                onChange={(e) =>
                  onChangeAudioLab({
                    ...audioLab,
                    preset: "custom",
                    bassEnhancementEnabled: e.target.checked
                  })
                }
              />
              <span>
                Bass Enhancement ({Math.round(audioLab.bassEnhancement * 100)}%)
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audioLab.bassEnhancement}
              onChange={(e) =>
                onChangeAudioLab({
                  ...audioLab,
                  preset: "custom",
                  bassEnhancement: Number(e.target.value)
                })
              }
            />

            <label className="toggle-label">
              <input
                type="checkbox"
                checked={audioLab.compressionEnabled}
                onChange={(e) =>
                  onChangeAudioLab({
                    ...audioLab,
                    preset: "custom",
                    compressionEnabled: e.target.checked
                  })
                }
              />
              <span>
                Dynamic Range Compression ({audioLab.compressionRatio}:1 @{" "}
                {audioLab.compressionThresholdDb} dB)
              </span>
            </label>

            <label className="toggle-label">
              <input
                type="checkbox"
                checked={audioLab.limiterEnabled}
                onChange={(e) =>
                  onChangeAudioLab({
                    ...audioLab,
                    preset: "custom",
                    limiterEnabled: e.target.checked
                  })
                }
              />
              <span>Limiter Ceiling ({audioLab.limiterCeilingDb} dB)</span>
            </label>

            <label className="toggle-label">
              <input
                type="checkbox"
                checked={audioLab.loudnessNormEnabled}
                onChange={(e) =>
                  onChangeAudioLab({
                    ...audioLab,
                    preset: "custom",
                    loudnessNormEnabled: e.target.checked
                  })
                }
              />
              <span>Loudness Normalization ({audioLab.targetLoudnessDb} LUFS)</span>
            </label>
          </div>
        </div>
      )}

      {tab === "per-track" && (
        <div className="audio-section">
          {!currentTrack ? (
            <p className="muted">
              Starte zuerst einen Song, um individuelle Per-Track-Einstellungen
              zu speichern.
            </p>
          ) : (
            <>
              <p className="muted">
                Aktiver Song: <strong>{currentTrack.title}</strong> –{" "}
                {currentTrack.artist}
              </p>

              <label className="slider-item">
                <span>Lautstärke-Trim ({trackTrimDb > 0 ? `+${trackTrimDb}` : trackTrimDb} dB)</span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={trackTrimDb}
                  onChange={(e) => setTrackTrimDb(Number(e.target.value))}
                />
              </label>

              <div className="home-actions">
                <button
                  type="button"
                  className="action-btn"
                  onClick={() =>
                    onSaveTrackTuning(currentTrack.id, {
                      trackId: currentTrack.id,
                      equalizer: {
                        ...equalizer,
                        bandsDb: [...equalizer.bandsDb]
                      },
                      slowedReverb: { ...slowedReverb },
                      audioLab: { ...audioLab },
                      volumeTrimDb: trackTrimDb,
                      updatedAt: Date.now()
                    })
                  }
                >
                  Aktuelle Audio-Settings für Song speichern
                </button>
                <button
                  type="button"
                  className="mini-chip-btn"
                  onClick={() => {
                    setTrackTrimDb(0);
                    onResetTrackTuning(currentTrack.id);
                  }}
                >
                  Song-Tuning zurücksetzen
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
