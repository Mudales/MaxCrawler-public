/** @type {import('tailwindcss').Config} */
// "Evening paper" palette: a flat warm-black ground, warm paper text, one violet
// accent used sparingly. `white` is remapped to the paper tone, so every
// text-white/xx and border-white/xx in the app reads warm rather than blue-white.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        white: '#efe9df',
        ink: { DEFAULT: '#0f0e12', 900: '#131217', 800: '#18171d', 700: '#201e26' },
        violet: { glow: '#9277ff', soft: '#bcaaff' },
        cyan: { glow: '#67c6bb' },
        rose: { glow: '#ff7a6b' },
        moss: '#9fd18b',
        primary: '#9277ff',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Hebrew"', 'system-ui', 'sans-serif'],
        display: ['"Frank Ruhl Libre"', '"IBM Plex Sans Hebrew"', 'serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(146,119,255,.35)',
        'glow-cyan': '0 0 0 1px rgba(103,198,187,.35)',
        lift: '0 18px 40px -24px rgba(0,0,0,.9)',
      },
      keyframes: {
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        drift: { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
      },
      animation: {
        'spin-slow': 'spin-slow 6s linear infinite',
        shimmer: 'shimmer 2.2s linear infinite',
        drift: 'drift 14s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
