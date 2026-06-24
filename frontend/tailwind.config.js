/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Unbounded", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
        body: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      colors: {
        ink: {
          0: "#050505",
          50: "#0A0A0F",
          100: "#12121A",
          200: "#1A1A24",
          300: "#252533",
          400: "#333344",
        },
        haze: {
          100: "#F8FAFC",
          200: "#CBD5E1",
          300: "#94A3B8",
          400: "#64748B",
          500: "#475569",
        },
        beam: {
          DEFAULT: "#14F195",
          soft: "#5FF4B8",
          deep: "#0BB873",
        },
        grape: {
          DEFAULT: "#9945FF",
          soft: "#B47BFF",
          deep: "#7B2FE0",
        },
        signal: {
          ok: "#14F195",
          warn: "#F59E0B",
          alert: "#EF4444",
        },
        border: "#1A1A24",
        background: "#050505",
        foreground: "#F8FAFC",
      },
      keyframes: {
        "pulse-dot": {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.4", transform: "scale(1.4)" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        "ticker-flash": {
          "0%": { color: "#14F195" },
          "100%": { color: "#F8FAFC" },
        },
        drift: {
          "0%": { transform: "translate(0,0)" },
          "50%": { transform: "translate(8px,-6px)" },
          "100%": { transform: "translate(0,0)" },
        },
        spin360: {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "pulse-dot": "pulse-dot 1.6s ease-in-out infinite",
        scan: "scan 6s linear infinite",
        "ticker-flash": "ticker-flash 1.5s ease-out",
        drift: "drift 7s ease-in-out infinite",
        "spin-slow": "spin360 30s linear infinite",
        "spin-slower": "spin360 60s linear infinite",
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
      },
      backgroundSize: {
        gridcell: "32px 32px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
