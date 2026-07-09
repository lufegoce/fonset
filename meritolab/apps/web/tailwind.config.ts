import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  darkMode: 'class', // modo oscuro + variante de alto contraste vía data-attribute
  theme: {
    extend: {
      colors: {
        primary: { 50: '#eef4ff', 100: '#dbe6fe', 300: '#93b4fd', 500: '#3b6ef8', 600: '#2554ec', 700: '#1d42d8', 800: '#1e38ae', 900: '#1e338a', 950: '#172154' },
        success: { 50: '#f0fdf4', 500: '#22c55e', 950: '#052e16' },
        danger: { 50: '#fef2f2', 500: '#ef4444', 950: '#450a0a' },
      },
    },
  },
  plugins: [],
} satisfies Config;
