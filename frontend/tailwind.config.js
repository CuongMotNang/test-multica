/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        primary: {
          DEFAULT: "var(--primary)",
          600: "var(--primary-600)",
        },
        accent: "var(--accent)",
        // status tokens (đơn)
        "st-pending": "var(--st-pending)",
        "st-accepted": "var(--st-accepted)",
        "st-assigned": "var(--st-assigned)",
        "st-onway": "var(--st-onway)",
        "st-arrived": "var(--st-arrived)",
        "st-progress": "var(--st-progress)",
        "st-completed": "var(--st-completed)",
        "st-cancelled": "var(--st-cancelled)",
      },
      fontFamily: {
        display: ["'Be Vietnam Pro'", "system-ui", "sans-serif"],
        sans: ["Manrope", "'Noto Sans SC'", "system-ui", "sans-serif"],
        zh: ["'Noto Sans SC'", "Manrope", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      borderRadius: {
        pill: "999px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(15,17,21,0.08), 0 8px 24px rgba(15,17,21,0.06)",
      },
    },
  },
  plugins: [],
};
