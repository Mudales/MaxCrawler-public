/** @type {import('tailwindcss').Config} */
// Velara palette (Jiro Build "AI Budget Tracker – Velara"): near-black ground,
// graphite cards with hairline borders, one purple accent (#A955F6).
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#050506', 900: '#0c0c0e', 800: '#111011', 700: '#161717', 600: '#1b1a1b' },
        line: { DEFAULT: '#232322', 2: '#2a2a2a' },
        mute: { 1: '#898989', 2: '#676766', 3: '#545555' },
        violet: { glow: '#A955F6', soft: '#c085fd', pale: '#e9d4fe', deep: '#8b5df7' },
        cyan: { glow: '#22d3ee' },
        rose: { glow: '#ff5c7a' },
        moss: '#2ecd71',
        primary: '#A955F6',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Hebrew"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"IBM Plex Sans Hebrew"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 20px rgba(168,85,247,.3)',
        'glow-lg': '0 0 40px rgba(168,85,247,.5)',
        lift: '0 30px 80px -30px rgba(0,0,0,.95)',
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
