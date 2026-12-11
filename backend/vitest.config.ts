import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // The first run downloads a MongoDB binary for the in-memory database,
    // so starting it can take much longer than the default 10 seconds.
    hookTimeout: 120_000,
  },
});
