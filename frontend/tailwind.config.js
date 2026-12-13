/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#eef5f0",
          100: "#d8e8de",
          200: "#b2d1bf",
          300: "#84b39a",
          400: "#559273",
          500: "#347455",
          600: "#245d42",
          700: "#174D32",
          800: "#123d28",
          900: "#0c2d1e",
          950: "#061b12",
        },
        leaf: {
          50: "#f2f8f2",
          100: "#e0efe1",
          200: "#c2dfc4",
          300: "#94c697",
          400: "#62a867",
          500: "#3E8E41",
          600: "#2f7133",
          700: "#285a2b",
          800: "#234825",
          900: "#1d3b1f",
        },
        earth: {
          50: "#fbf8f3",
          100: "#f4ecdf",
          200: "#e8d7bd",
          300: "#D8C3A5",
          400: "#c6a77c",
          500: "#b28c5d",
          600: "#9d754c",
          700: "#835e40",
          800: "#6c4e3b",
          900: "#5a4333",
        },
        // Slightly darker muted greys keep small labels readable on cream and white
        // surfaces while preserving the warm, earthy palette.
        stone: {
          400: "#736e68",
          500: "#635e59",
        },
        cream: "#F8F5EE",
        ink: "#14251C",
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 18px 60px -28px rgba(23, 77, 50, 0.35)",
        card: "0 10px 40px -20px rgba(23, 77, 50, 0.28)",
        lift: "0 24px 70px -30px rgba(6, 27, 18, 0.45)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "soft-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(62, 142, 65, 0.45)" },
          "50%": { boxShadow: "0 0 0 14px rgba(62, 142, 65, 0)" },
        },
        "slide-in": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.5s ease both",
        "soft-pulse": "soft-pulse 2.4s ease-in-out infinite",
        "slide-in": "slide-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both",
        float: "float 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
