import type { CapacitorConfig } from "@capacitor/cli";

const TINTA = "#15141b";

const config: CapacitorConfig = {
  appId: "shop.aurorastudios.app",
  appName: "Aurora Studios",
  webDir: "out",
  backgroundColor: TINTA,
  plugins: {
    // La app la retira en cuanto está lista; los 3 s son la red de seguridad.
    SplashScreen: { launchAutoHide: true, launchShowDuration: 3000, backgroundColor: TINTA },
    SystemBars: { insetsHandling: "css", initialViewportFitValueHint: "cover", style: "DARK" },
  },
};

export default config;
