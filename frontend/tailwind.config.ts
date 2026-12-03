import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: "#FAF6F0",
        ivoryCard: "#FFFDF9",
        ivoryMuted: "#F1E9DC",
        ink: "#121011",
        charcoal: "#1E191B",
        burgundy: "#6B1D2F",
        burgundyDark: "#4C1220",
        burgundyLight: "#8E2840",
        borderWarm: "#DFD3C2",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
