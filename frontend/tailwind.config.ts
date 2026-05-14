import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#B71C1C',
          50: '#FFEBEE',
          100: '#FFCDD2',
          200: '#EF9A9A',
          300: '#E57373',
          600: '#E53935',
          700: '#D32F2F',
          800: '#C62828',
          900: '#B71C1C',
        },
        accent: {
          DEFAULT: '#1565C0',
          50: '#E3F2FD',
          100: '#BBDEFB',
          500: '#2196F3',
          700: '#1976D2',
          900: '#0D47A1',
        },
        cta: {
          DEFAULT: '#F9A825',
          light: '#FFF9C4',
          dark: '#F57F17',
        },
        success: {
          DEFAULT: '#1B5E20',
          light: '#E8F5E9',
        },
        background: '#FAFAFA',
      },
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
