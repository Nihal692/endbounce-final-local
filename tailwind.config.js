import defaultTheme from "tailwindcss/defaultTheme";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", ...defaultTheme.fontFamily.sans],
      },
      colors: {
        dark: {
          900: "#0f172a",
          800: "#1e293b",
          700: "#334155",
          600: "#475569",
        },
      },
    },
  },
  safelist: [
    {
      // 🎯 This regex will keep all your needed gradient/bg/text/border classes
      pattern:
        /(from|to|bg|text|border)-(purple|indigo|blue|red|teal|green|pink|yellow|gray)-(50|100|400|500|600)/,
    },
  ],
  plugins: [],
};
