/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0D3B66",
          dark: "#082A4A",
          light: "#EAF1FA",
        },
        brand: {
          green: "#28A745",
          greenDark: "#1F7A34",
          yellow: "#FFC107",
        },
        ink: "#2B2E33",
        surface: "#F6F8FA",
      },
      fontFamily: {
        display: ["Poppins", "sans-serif"],
        body: ["Montserrat", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)",
        soft: "0 4px 16px rgba(13,59,102,0.08)",
      },
      borderRadius: {
        xl2: "14px",
      },
    },
  },
  plugins: [],
};
