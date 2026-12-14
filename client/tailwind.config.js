/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        gold: "#f5c542",
        ludored: "#e23b3b",
        ludogreen: "#2fa84f",
        ludoyellow: "#f2c200",
        ludoblue: "#2b6fe0",
        teal: { 950: "#06201d", 900: "#0a2e29", 800: "#103f38" },
        coral: "#ff7a59",
        cream: "#f6ecd9",
      },
      backgroundImage: {
        "radial-glow": "radial-gradient(circle at 50% 0%, rgba(245,197,66,0.15), transparent 60%)",
      },
      keyframes: {
        "drift-right": {
          "0%": { transform: "translateX(-10vw) translateY(0)" },
          "50%": { transform: "translateX(50vw) translateY(-18px)" },
          "100%": { transform: "translateX(110vw) translateY(0)" },
        },
        "drift-left": {
          "0%": { transform: "translateX(10vw) translateY(0)" },
          "50%": { transform: "translateX(-50vw) translateY(14px)" },
          "100%": { transform: "translateX(-110vw) translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-16px) rotate(-2deg)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        sway: {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
      },
      animation: {
        "drift-right": "drift-right 26s linear infinite",
        "drift-left": "drift-left 32s linear infinite",
        float: "float 6s ease-in-out infinite",
        "float-slow": "float-slow 8s ease-in-out infinite",
        sway: "sway 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
