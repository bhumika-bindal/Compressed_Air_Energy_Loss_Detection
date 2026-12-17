/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'navy': {
          900: '#0a0e1a',
          800: '#0d1228',
          700: '#111827',
          600: '#1a2340',
          500: '#243050',
        },
        'slate-dark': '#1e2533',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    }
  },
  plugins: [
    require('@tailwindcss/forms')
  ]
};

