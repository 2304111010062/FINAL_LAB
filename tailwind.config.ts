import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plex-sans)", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["var(--font-plex-mono)", "'Courier New'", "Courier", "monospace"],
        courier: ["'Courier New'", "Courier", "monospace"],
        arial: ["Arial", "sans-serif"],
      },
      colors: {
        canvas: "#F7F8FA",
        surface: "#FFFFFF",
        subtle: "#F1F3F6",
        line: "#DFE3EA",
        "line-strong": "#C8D0DC",
        ink: {
          DEFAULT: "#141923",
          secondary: "#4B5565",
          muted: "#7D8696",
        },
        signal: {
          DEFAULT: "#1D4ED8",
          hover: "#1E40AF",
          deep: "#1E3A8A",
          border: "#93B4F5",
          soft: "#EFF4FF",
          tint: "#F5F8FF",
        },
      },
    },
  },
  plugins: [],
};
export default config;
