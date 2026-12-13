import { useEffect, useState } from "react";
import { AppNavigator } from "../navigation/AppNavigator";
import { MiniPlayer } from "../components/MiniPlayer";
import { nativeBridge } from "../services/nativeBridge";
import type { AppRoute, PlaybackState } from "../types/player";

export function App() {
  const [route, setRoute] = useState<AppRoute>("home");
  const [bridgeStatus, setBridgeStatus] = useState<string>("Prüfe Bridge...");
  const [playback, setPlayback] = useState<PlaybackState>({
    currentTrack: null,
    isPlaying: false,
    positionSec: 0,
    durationSec: 0,
    isNativeConnected: false
  });

  useEffect(() => {
    let active = true;
    nativeBridge.ping().then((res) => {
      if (!active) return;
      setBridgeStatus(res.ok ? `Bereit (${res.platform})` : "Fallback aktiv");
      setPlayback((prev) => ({ ...prev, isNativeConnected: res.ok }));
    });
    return () => {
      active = false;
    };
  }, []);

  const handleTogglePlay = async () => {
    if (playback.isPlaying) {
      await nativeBridge.pause();
      setPlayback((prev) => ({ ...prev, isPlaying: false }));
    } else {
      await nativeBridge.play();
      setPlayback((prev) => ({ ...prev, isPlaying: true }));
    }
  };

  const handleNext = async () => {
    await nativeBridge.next();
    setPlayback((prev) => ({ ...prev, positionSec: 0 }));
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Liner Audio</h1>
        <span className="status-pill">{bridgeStatus}</span>
      </header>

      <main className="app-main">
        {route === "home" && (
          <section className="panel">
            <h2>Phase 1 – Grundgerüst</h2>
            <p className="muted">
              Minimalistisches Dark-Mode-Fundament mit React 18, TypeScript,
              Capacitor und Android-Bridge. Lokale Musikwiedergabe folgt in
              Phase 2 und Phase 3.
            </p>
          </section>
        )}

        {route === "library" && (
          <section className="panel">
            <h2>Musikbibliothek</h2>
            <p className="muted">
              Lokale Titel, Alben, Künstler und Ordner werden in Phase 2
              eingebunden.
            </p>
          </section>
        )}

        {route === "search" && (
          <section className="panel">
            <h2>Suche</h2>
            <p className="muted">
              Schnelle lokale Suche folgt gemeinsam mit der Bibliothek.
            </p>
          </section>
        )}

        {route === "settings" && (
          <section className="panel">
            <h2>Einstellungen</h2>
            <p className="muted">
              Offline-first, keine Accounts, keine Werbung, keine Tracking-Dienste.
            </p>
          </section>
        )}
      </main>

      <MiniPlayer
        playback={playback}
        onTogglePlay={handleTogglePlay}
        onNext={handleNext}
      />

      <AppNavigator activeRoute={route} onSelectRoute={setRoute} />
    </div>
  );
}
