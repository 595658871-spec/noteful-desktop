/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        noteful: {
          bg: '#1a1a2e',
          sidebar: '#16213e',
          toolbar: '#0f3460',
          accent: '#e94560',
          gold: '#f5c518',
        },
      },
    },
  },
  plugins: [],
}
