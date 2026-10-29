/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#F8FAF7',
        surface: '#FFFFFF',
        'surface-subtle': '#F2F6F3',
        primary: {
          DEFAULT: '#178354',
          hover: '#136e47',
          dark: '#105C3B',
          light: '#E7F4EE',
        },
        accent: {
          gold: '#D6A32A',
          'gold-light': '#FDF6E2',
          'gold-dark': '#B5861B',
        },
        content: {
          main: '#17231D',
          secondary: '#65736A',
          muted: '#8E9E94',
        },
        line: {
          border: '#E1E8E2',
          subtle: '#EEF2EF',
        },
        status: {
          pending: '#F59E0B',
          approved: '#10B981',
          rejected: '#EF4444',
          correction: '#6366F1',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Oxygen',
          'Ubuntu',
          'Cantarell',
          'sans-serif',
        ],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(16, 92, 59, 0.05), 0 1px 2px 0 rgba(16, 92, 59, 0.03)',
        card: '0 4px 6px -1px rgba(16, 92, 59, 0.06), 0 2px 4px -1px rgba(16, 92, 59, 0.04)',
        hover: '0 10px 15px -3px rgba(16, 92, 59, 0.08), 0 4px 6px -2px rgba(16, 92, 59, 0.05)',
      },
    },
  },
  plugins: [],
};
