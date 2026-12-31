import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1" },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./src/tests/setup.ts"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id: string) =>
          /node_modules[\\/](three|@react-three)/.test(id)
            ? "three"
            : undefined,
      },
    },
  },
});
