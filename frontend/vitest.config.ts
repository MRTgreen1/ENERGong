import path from "node:path"
import react from "@vitejs/plugin-react-swc"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    css: false,
    // Playwright's E2E specs live in tests/**/*.spec.ts — keep this unit
    // runner scoped to src/ so the two suites don't collide.
    include: ["src/**/*.test.{ts,tsx}"],
  },
})
