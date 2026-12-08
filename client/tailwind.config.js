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
      },
      backgroundImage: {
        "radial-glow": "radial-gradient(circle at 50% 0%, rgba(245,197,66,0.15), transparent 60%)",
      },
    },
  },
  plugins: [],
};
