import { Capacitor, registerPlugin } from "@capacitor/core";
import type { NativeBridgePlugin } from "../types/player";

const RegisteredMusicBridge = registerPlugin<NativeBridgePlugin>("MusicBridge");

class NativeBridgeService implements NativeBridgePlugin {
  private isAndroidNative(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  }

  async ping(): Promise<{ ok: boolean; platform: string }> {
    const platform = Capacitor.getPlatform();
    if (!this.isAndroidNative()) {
      return { ok: true, platform };
    }
    try {
      return await RegisteredMusicBridge.ping();
    } catch {
      return { ok: false, platform };
    }
  }

  async loadTrack(uri: string): Promise<void> {
    if (!this.isAndroidNative()) {
      return;
    }
    await RegisteredMusicBridge.loadTrack(uri);
  }

  async play(): Promise<void> {
    if (!this.isAndroidNative()) {
      return;
    }
    await RegisteredMusicBridge.play();
  }

  async pause(): Promise<void> {
    if (!this.isAndroidNative()) {
      return;
    }
    await RegisteredMusicBridge.pause();
  }

  async next(): Promise<void> {
    if (!this.isAndroidNative()) {
      return;
    }
    await RegisteredMusicBridge.next();
  }

  async previous(): Promise<void> {
    if (!this.isAndroidNative()) {
      return;
    }
    await RegisteredMusicBridge.previous();
  }

  async seekTo(positionSec: number): Promise<void> {
    if (!this.isAndroidNative()) {
      return;
    }
    const safeSec = Math.max(0, Math.floor(positionSec));
    await RegisteredMusicBridge.seekTo(safeSec);
  }
}

export const nativeBridge = new NativeBridgeService();
