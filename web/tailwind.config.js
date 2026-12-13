/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#07060d', 900: '#0b0a14', 800: '#100e1c', 700: '#171428' },
        violet: { glow: '#7c5cff', soft: '#a78bfa' },
        cyan: { glow: '#22d3ee' },
        rose: { glow: '#ff5c8a' },
        primary: '#7c5cff',
      },
      fontFamily: { sans: ['"Heebo Variable"', 'Heebo', 'system-ui', 'sans-serif'] },
      boxShadow: {
        glow: '0 0 40px -8px rgba(124,92,255,.55)',
        'glow-cyan': '0 0 40px -10px rgba(34,211,238,.5)',
      },
      keyframes: {
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: {
        'spin-slow': 'spin-slow 6s linear infinite',
        shimmer: 'shimmer 2.2s linear infinite',
      },
    },
  },
  plugins: [],
};
