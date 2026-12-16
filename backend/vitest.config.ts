import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // The first run downloads a MongoDB binary for the in-memory database,
    // so starting it can take much longer than the default 10 seconds.
    hookTimeout: 120_000,
    coverage: {
      // "v8" uses the coverage that is built into Node, no extra instrumenting
      provider: "v8",
      // "text" prints a table in the terminal, "lcov" writes coverage/lcov.info for SonarQube
      reporter: ["text", "lcov"],
      // Count every source file, even one that no test imports (it shows as 0%)
      include: ["src/**/*.ts"],
      // Not counted: the tests themselves, the test database helper and index.ts
      // (it only connects to the real database and starts the server, so it cannot
      // run in a unit test). Keep this list the same as sonar.coverage.exclusions.
      exclude: ["src/**/*.test.ts", "src/testDb.ts", "src/index.ts"],
    },
  },
});
