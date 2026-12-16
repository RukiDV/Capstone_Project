import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
  test: {
    coverage: {
      // "v8" uses the coverage that is built into the engine, no extra instrumenting
      provider: "v8",
      // "text" prints a table in the terminal, "lcov" writes coverage/lcov.info for SonarQube
      reporter: ["text", "lcov"],
      // Count every source file, even one that no test imports (it shows as 0%)
      include: ["src/**/*.{ts,tsx}"],
      // Not counted: the tests themselves and code that needs a real browser or
      // hardware: the start of the app (main.tsx), canvas drawing (snakeRenderer.ts),
      // sound (sounds.ts) and the unused demo game from #5. Keep this list the same
      // as sonar.coverage.exclusions in sonar-project.properties.
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/main.tsx",
        "src/engine/demoGame.ts",
        "src/games/pixelViper/snakeRenderer.ts",
        "src/games/pixelViper/sounds.ts",
      ],
    },
  },
})
