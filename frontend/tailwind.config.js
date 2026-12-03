/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'var(--color-primary)',
          'primary-hover': 'var(--color-primary-hover)',
          'primary-light': 'var(--color-primary-light)',
          secondary: 'var(--color-secondary)',
          tertiary: 'var(--color-tertiary)',
          'tertiary-hover': 'var(--color-tertiary-hover)',
          'tertiary-light': 'var(--color-tertiary-light)',
          surface: 'var(--color-surface)',
          border: 'var(--color-border)',
          muted: 'var(--color-muted)',
          gold: '#D4AF37',
          'gold-light': '#F4E8C1',
        },
      },
      fontFamily: {
        serif: ['Supreme', 'Arial', 'sans-serif'],
        display: ['Supreme', 'Arial', 'sans-serif'],
        editorial: ['Supreme', 'Arial', 'sans-serif'],
        caps: ['Supreme', 'Arial', 'sans-serif'],
        sans: ['Supreme', 'Arial', 'sans-serif'],
      },
      fontWeight: { light: '400', normal: '400', medium: '500', semibold: '500', bold: '500', extrabold: '700', black: '700' },
      boxShadow: {
        'luxury': '0 10px 30px -10px rgba(38, 21, 61, 0.15)',
        'luxury-hover': '0 20px 40px -15px rgba(131, 102, 176, 0.25)',
        'glow': '0 0 25px rgba(131, 102, 176, 0.35)',
      },
    },
  },
  plugins: [],
};
