import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".");
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url || key) {
    if (!url || !/^https?:\/\/[^/\s?#@]+\/?$/.test(url) ||
        !key?.startsWith("sb_publishable_")) {
      throw new Error(
        "Set a Supabase project URL and an sb_publishable_ key, or leave both blank for guest mode.",
      );
    }
  }
  return {
    plugins: [tailwindcss()],
    build: { outDir: "build" },
    server: {
      port: 3210,
      fs: {
        deny: [
          ".env",
          ".env.*",
          "*.{crt,pem}",
          "**/.git/**",
          "**/.codex/**",
          "**/.mcp.json",
        ],
      },
    },
  };
});
