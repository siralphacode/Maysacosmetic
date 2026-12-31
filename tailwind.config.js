/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './App.tsx', './pages/**/*.{ts,tsx}', './types.ts'],
  theme: {
    extend: {
      colors: {
        background: '#0B0B0C',
        surface: '#121214',
        muted: 'rgba(255, 255, 255, 0.65)',
        border: 'rgba(255, 255, 255, 0.08)',
        accent: '#FFFFFF',
        danger: '#FF3B30',
        success: '#34C759',
      },
      spacing: {
        4.5: '1.125rem',
        6.5: '1.625rem',
      },
      fontSize: {
        '2.5xl': ['1.75rem', { lineHeight: '2.15rem' }],
        '3.5xl': ['2rem', { lineHeight: '2.4rem' }],
      },
    },
  },
  plugins: [],
};
