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
        /* ── Industrial Excellence System — Mohamed El Sawy ── */
        primary: {
          DEFAULT: '#00658d',
          container: '#00aeef',
          fixed: '#c6e7ff',
        },
        secondary: {
          DEFAULT: '#a6191c',
          container: '#ff5b53',
        },
        surface: {
          DEFAULT: '#f9f9f9',
          low: '#f3f3f3',
          container: '#eeeeee',
          high: '#e8e8e8',
          highest: '#e2e2e2',
          white: '#ffffff',
        },
        'on-surface': {
          DEFAULT: '#1a1c1c',
          variant: '#3e4850',
        },
        outline: {
          DEFAULT: '#6e7881',
          variant: '#bdc8d1',
        },
        error: { DEFAULT: '#ba1a1a' },
        accent: '#00aeef',
        brand:  '#a6191c',
        /* Legacy aliases (keep so old code doesn't break immediately) */
        charcoal: { DEFAULT: '#1a1c1c' },
        light: { gray: '#e2e2e2', offwhite: '#f9f9f9' },
        background: '#f9f9f9',
      },
      fontFamily: {
        sans:  ['"IBM Plex Sans Arabic"', 'sans-serif'],
        ibm:   ['"IBM Plex Sans Arabic"', 'sans-serif'],
        cairo: ['Cairo', 'sans-serif'],
        /* Legacy aliases */
        bebas:              ['"IBM Plex Sans Arabic"', 'sans-serif'],
        barlow:             ['"IBM Plex Sans Arabic"', 'sans-serif'],
        'barlow-condensed': ['"IBM Plex Sans Arabic"', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        sm:  '0.125rem',
        md:  '0.375rem',
        lg:  '0.5rem',
        xl:  '0.75rem',
        full: '9999px',
      },
      boxShadow: {
        card:       '0 1px 3px 0 rgb(0 0 0 / 0.06)',
        'card-hover':'0 4px 12px 0 rgb(0 101 141 / 0.12)',
      },
      keyframes: {
        'cart-bump': {
          '0%':   { transform: 'scale(1) rotate(0deg)' },
          '25%':  { transform: 'scale(1.35) rotate(-12deg)' },
          '50%':  { transform: 'scale(0.92) rotate(8deg)' },
          '75%':  { transform: 'scale(1.15) rotate(-4deg)' },
          '100%': { transform: 'scale(1) rotate(0deg)' },
        },
        'badge-pop': {
          '0%':   { transform: 'scale(0)' },
          '60%':  { transform: 'scale(1.4)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'cart-bump': 'cart-bump 0.5s ease-in-out',
        'badge-pop': 'badge-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
}

export default config
