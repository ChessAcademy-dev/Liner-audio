import { useState } from "react";
import { ACCENT_PALETTES } from "../theme/themeManager";
import {
  formatRemainingTimer,
  SLEEP_TIMER_PRESETS_MIN
} from "../timer/sleepTimerEngine";
import type {
  AccentColorId,
  AppSettingsState,
  SleepTimerState,
  ThemeModeId
} from "../types/player";

interface SettingsSleepTimerViewProps {
  settings: AppSettingsState;
  sleepTimer: SleepTimerState;
  currentTrackRemainingSec: number;
  tracksCount: number;
  playlistsCount: number;
  onChangeSettings: (next: AppSettingsState) => void;
  onStartTimerMinutes: (minutes: number) => void;
  onStartEndOfTrackTimer: () => void;
  onCancelTimer: () => void;
  onResetAppData: () => void;
}

const THEME_MODES: Array<{ id: ThemeModeId; label: string }> = [
  { id: "dark", label: "Dark" },
  { id: "amoled", label: "AMOLED" },
  { id: "light", label: "Light" }
];

export function SettingsSleepTimerView({
  settings,
  sleepTimer,
  currentTrackRemainingSec,
  tracksCount,
  playlistsCount,
  onChangeSettings,
  onStartTimerMinutes,
  onStartEndOfTrackTimer,
  onCancelTimer,
  onResetAppData
}: SettingsSleepTimerViewProps) {
  const [customMinutes, setCustomMinutes] = useState<number>(20);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  return (
    <section className="panel" aria-label="Einstellungen und Sleep-Timer">
      <h2>Design, Sleep-Timer & Einstellungen</h2>
      <p className="muted">
        Offline-first · Lokale Daten · Titel: {tracksCount} · Playlists:{" "}
        {playlistsCount}
      </p>

      <div className="settings-group">
        <h3>Theme & Design-Tokens</h3>

        <div className="home-actions">
          {THEME_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`mini-chip-btn ${settings.themeMode === mode.id ? "is-selected" : ""}`}
              onClick={() =>
                onChangeSettings({ ...settings, themeMode: mode.id })
              }
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="home-actions">
          {ACCENT_PALETTES.map((palette) => (
            <button
              key={palette.id}
              type="button"
              className={`mini-chip-btn ${settings.accentColor === palette.id ? "is-selected" : ""}`}
              onClick={() =>
                onChangeSettings({ ...settings, accentColor: palette.id })
              }
            >
              {palette.label}
            </button>
          ))}
        </div>

        <div className="settings-toggles">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={settings.compactMode}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  compactMode: e.target.checked
                })
              }
            />
            <span>Kompakte Abstände (Compact Spacing)</span>
          </label>

          <label className="toggle-label">
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  highContrast: e.target.checked
                })
              }
            />
            <span>Erhöhter Kontrast (High Contrast Borders)</span>
          </label>

          <label className="toggle-label">
            <input
              type="checkbox"
              checked={settings.autoResumeOnBridge}
              onChange={(e) =>
                onChangeSettings({
                  ...settings,
                  autoResumeOnBridge: e.target.checked
                })
              }
            />
            <span>Native Bridge Status automatisch prüfen</span>
          </label>
        </div>
      </div>

      <div className="settings-group">
        <h3>Sleep-Timer</h3>
        <p className="muted">
          Status:{" "}
          {sleepTimer.active
            ? `Aktiv (${formatRemainingTimer(sleepTimer.remainingSec)} verbleibend)${
                sleepTimer.endOfTrackOnly ? " · Bis Song-Ende" : ""
              }`
            : "Inaktiv"}
        </p>

        <div className="home-actions">
          {SLEEP_TIMER_PRESETS_MIN.map((min) => (
            <button
              key={min}
              type="button"
              className="mini-chip-btn"
              onClick={() => onStartTimerMinutes(min)}
            >
              {min} Min
            </button>
          ))}
          <button
            type="button"
            className="mini-chip-btn"
            disabled={currentTrackRemainingSec <= 0}
            onClick={onStartEndOfTrackTimer}
          >
            Song-Ende ({formatRemainingTimer(currentTrackRemainingSec)})
          </button>
        </div>

        <div className="library-toolbar">
          <input
            type="number"
            min={1}
            max={360}
            className="sort-select"
            value={customMinutes}
            aria-label="Eigene Minuten für Sleep-Timer"
            onChange={(e) => setCustomMinutes(Number(e.target.value) || 1)}
          />
          <button
            type="button"
            className="action-btn"
            onClick={() => onStartTimerMinutes(customMinutes)}
          >
            Timer starten
          </button>
          {sleepTimer.active && (
            <button
              type="button"
              className="mini-chip-btn"
              onClick={onCancelTimer}
            >
              Abbrechen
            </button>
          )}
        </div>

        <label className="toggle-label">
          <input
            type="checkbox"
            checked={settings.sleepFadeOutEnabled}
            onChange={(e) =>
              onChangeSettings({
                ...settings,
                sleepFadeOutEnabled: e.target.checked
              })
            }
          />
          <span>Sanftes Ausblenden in den letzten 15 Sekunden</span>
        </label>
      </div>

      <div className="settings-group">
        <h3>Lokale Daten</h3>
        {!confirmReset ? (
          <button
            type="button"
            className="mini-chip-btn"
            onClick={() => setConfirmReset(true)}
          >
            Gespeicherte App-Daten zurücksetzen
          </button>
        ) : (
          <div className="home-actions">
            <button
              type="button"
              className="action-btn"
              onClick={() => {
                setConfirmReset(false);
                onResetAppData();
              }}
            >
              Wirklich zurücksetzen
            </button>
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => setConfirmReset(false)}
            >
              Abbrechen
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
