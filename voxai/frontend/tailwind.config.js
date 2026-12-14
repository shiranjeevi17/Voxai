import typography from '@tailwindcss/typography'

/** Deep violet on black (dark) and soft violet on white (light), as specified in the brief. */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { 950: '#07050d', 900: '#0d0a17', 800: '#161226', 700: '#221c3a' },
        vox: { 50: '#f5f2ff', 100: '#ebe5ff', 200: '#d6caff', 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 900: '#2e1065' },
      },
    },
  },
  plugins: [typography],
}
