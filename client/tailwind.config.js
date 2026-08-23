/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#0a0b10',
          900: '#0f1117',
          850: '#12141c',
          800: '#171a24',
          750: '#1c1f2b',
          700: '#232636',
          600: '#2e3245',
          500: '#3d4258',
        },
        accent: {
          400: '#8b7bff',
          500: '#7c6cf5',
          600: '#6a5ae0',
          700: '#5949c2',
        },
        online: '#3ddc97',
        idle: '#f5b942',
        danger: '#f24957',
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(0,0,0,0.45)',
        glow: '0 0 0 1px rgba(124,108,245,0.25), 0 8px 30px -6px rgba(124,108,245,0.35)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        popIn: { from: { opacity: 0, transform: 'scale(0.94)' }, to: { opacity: 1, transform: 'scale(1)' } },
      },
      animation: {
        fadeIn: 'fadeIn 0.2s ease-out',
        popIn: 'popIn 0.18s ease-out',
      },
    },
  },
  plugins: [],
};
