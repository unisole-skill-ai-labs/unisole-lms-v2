/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        carbon: {
          canvas: "#0A0A0B",
          rail: "#0E0E11",
          card: "#111114",
          elevated: "#17171B",
          border: "#222226",
          borderHover: "#34343B",
          text: "#F5F5F7",
          muted: "#8E8E93",
          subtle: "#5C5C63",
          lime: "#C8F169",
        },
      },
      boxShadow: {
        bento: "inset 0 1px 0 0 rgba(255,255,255,0.04), 0 8px 24px -12px rgba(0,0,0,0.6)",
        "bento-hover": "inset 0 1px 0 0 rgba(255,255,255,0.07), 0 14px 32px -12px rgba(0,0,0,0.75)",
      },
    },
  },
  plugins: [],
};
