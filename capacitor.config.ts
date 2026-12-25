import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "shop.aurorastudios.app",
  appName: "Aurora Studios",
  webDir: "out",
  plugins: {
    // La app la retira en cuanto está lista; los 3 s son la red de seguridad.
    SplashScreen: { launchAutoHide: true, launchShowDuration: 3000 },
    SystemBars: { insetsHandling: "css", initialViewportFitValueHint: "cover", style: "DEFAULT" },
  },
};

export default config;
