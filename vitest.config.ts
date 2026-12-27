import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Simule un serveur en UTC (comme en production) : les fonctions doivent
// raisonner en heure du Maroc (Africa/Casablanca) sans dépendre du fuseau du process.
process.env.TZ = "UTC";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { TZ: "UTC" },
    setupFiles: ["./tests/setup.ts"],
  },
});
