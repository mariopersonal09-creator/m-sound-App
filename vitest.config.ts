import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Las suites de geometría 3D saturan la CPU si se abre un proceso por núcleo.
    maxWorkers: 3,
    include: ["tests/**/*.test.ts"],
  },
});
