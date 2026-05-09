/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#185FA5',
          50: '#EBF3FB',
          100: '#C8DDF4',
          200: '#A5C7ED',
          300: '#82B1E6',
          400: '#5F9BDF',
          500: '#185FA5',
          600: '#134E88',
          700: '#0E3D6B',
          800: '#092C4E',
          900: '#041B31',
        },
        secondary: {
          DEFAULT: '#0D7377',
        },
        fonset: {
          success: '#166534',
          warning: '#D97706',
          danger: '#DC2626',
          bg: '#FAFAFA',
          surface: '#FFFFFF',
          border: '#E5E7EB',
        },
      },
    },
  },
  plugins: [],
}
