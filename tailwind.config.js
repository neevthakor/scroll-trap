/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070b14',
          900: '#0b1220',
          850: '#101a2e',
          800: '#16223b',
          700: '#203052',
        },
        time: '#f5c451',
        focus: '#38bdf8',
        done: '#34d399',
        coral: '#fb7185',
      },
      fontFamily: {
        display: ['"Lilita One"', 'sans-serif'],
        sans: ['"Nunito Variable"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
