import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#f2f8f4",
          100: "#daf0e4",
          200: "#b4e0c9",
          300: "#85cba7",
          400: "#54b280",
          500: "#319963",
          600: "#227854",
          700: "#1d5d46",
          800: "#1a4838",
          900: "#102e24"
        }
      }
    }
  },
  plugins: []
};

export default config;
