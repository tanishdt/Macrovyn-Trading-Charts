/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: {
          app: 'var(--bg-app)',
          primary: 'var(--bg-primary)',
          secondary: 'var(--bg-secondary)',
          tertiary: 'var(--bg-tertiary)',
        },
        accent: {
          green: 'var(--accent-green)',
          red: 'var(--accent-red)',
          blue: 'var(--accent-blue)',
          gold: 'var(--accent-gold)',
        }
      }
    },
  },
  plugins: [],
}
