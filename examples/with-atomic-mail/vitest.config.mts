import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.spec.ts"],
    // Skip the SDK's development-only model registry refresh during import.
    env: { NODE_ENV: "production" },
  },
});
