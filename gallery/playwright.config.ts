import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  fullyParallel: true,
  workers: "100%",
  reporter: "list",
  use: { baseURL: "http://localhost:5223", viewport: { width: 1280, height: 800 }, contextOptions: { reducedMotion: "reduce" } },
  webServer: { command: "npx vite --config gallery/vite.config.ts --logLevel error", cwd: "..", url: "http://localhost:5223", reuseExistingServer: false },
});
