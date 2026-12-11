import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: /live-.*\.spec\.ts/,
  use: { baseURL: "http://localhost:3000" },
});
