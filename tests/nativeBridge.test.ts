import { describe, expect, it } from "vitest";
import { nativeBridge } from "../src/services/nativeBridge";

describe("nativeBridge", () => {
  it("liefert im Web- oder Test-Kontext einen sauberen Fallback ohne Absturz", async () => {
    const res = await nativeBridge.ping();
    expect(res.ok).toBe(true);
    await expect(nativeBridge.play()).resolves.toBeUndefined();
    await expect(nativeBridge.pause()).resolves.toBeUndefined();
    await expect(nativeBridge.seekTo(-5)).resolves.toBeUndefined();
  });
});
