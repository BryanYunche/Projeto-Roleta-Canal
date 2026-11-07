import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0c0b0a",
        panel: "#161311",
        line: "#2c261f",
        ember: "#e39b45",
        mist: "#a3988c",
      },
      fontFamily: {
        display: ["Cinzel", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(227,155,69,0.25), 0 20px 50px rgba(0,0,0,0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
