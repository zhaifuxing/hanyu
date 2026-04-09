/** @type {import("tailwindcss").Config} */
module.exports = {
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./context/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: "#2563eb",
        secondary: "#f97316",
        warm: {
          border: "#B77C13",
          peach: "#EEB4A4",
          salmon: "#EDAE9D",
          pink: "#FEE0E4",
          "pink-light": "#FEDEE2",
          orange: "#FED9A9",
          "orange-deep": "#FED6A2",
          mint: "#C8DAD6",
          "mint-light": "#C2D6D2",
          "mint-mid": "#C7D9D5",
          bg: "#FFF9F5",
          text: "#191919",
          "text-sub": "#333333",
        },
      },
    },
  },
  plugins: [],
};


