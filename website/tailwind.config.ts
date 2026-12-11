import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    // @tbc/support-chat renders SupportChatShell from outside this app's own
    // directory — without this, Tailwind's content scan never sees its
    // classes (e.g. z-[120]) and they silently compile out, leaving the
    // fixed chat trigger with no stacking order.
    "../../packages/support-chat/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#0A0E1A",
        coral: "#FF5C4D",
        teal: "#2DD4BF",
        amber: "#F5A623",
        ep: {
          navy: "#0f172a",
          "navy-800": "#1e293b",
          blue: "#2563eb",
          "blue-hover": "#1d4ed8",
          "blue-50": "#eff6ff",
          teal: "#0891b2",
          surface: "#f8fafc",
          "surface-2": "#f1f5f9",
          mint: "#f0fdfa",
          text: "#1e293b",
          muted: "#64748b",
          border: "#e2e8f0",
          green: "#10b981",
          amber: "#d97706",
        },
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "DM Sans", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "ep-cta": "linear-gradient(135deg, #2563eb 0%, #0891b2 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
