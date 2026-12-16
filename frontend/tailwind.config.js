/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#06070b',
          900: '#0b0e14',
          850: '#10141d',
          800: '#151a26',
        },
      },
      boxShadow: {
        glow: '0 0 40px -12px rgba(20, 184, 166, 0.25)',
      },
    },
  },
  plugins: [],
};
