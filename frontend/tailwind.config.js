/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Bauhaus primary palette — use sparingly as accents
        bblue:  { DEFAULT: '#1B4FFF', light: '#EEF2FF', dark: '#1239CC' },
        bred:   { DEFAULT: '#E3000F', light: '#FFF0F0', dark: '#B0000B' },
        byellow:{ DEFAULT: '#F5C800', light: '#FFFBEA', dark: '#C9A200' },
        // Neutrals
        ink:    { 900: '#111111', 700: '#333333', 500: '#666666', 300: '#AAAAAA', 100: '#F2F2F2' },
        surface: '#FFFFFF',
        canvas:  '#F5F5F5',
      },
      fontFamily: {
        sans: ['Helvetica Neue', 'Helvetica', 'Arial', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '2px',
        sm: '2px',
        md: '4px',
        lg: '4px',
        xl: '4px',
        full: '9999px',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(0,0,0,0.08)',
        focus: '0 0 0 2px #111111',
      },
    },
  },
  plugins: [],
}
