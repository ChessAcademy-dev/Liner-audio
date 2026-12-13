import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.localaudio.linermusic",
  appName: "Liner Audio",
  webDir: "dist",
  server: {
    androidScheme: "https"
  }
};

export default config;
