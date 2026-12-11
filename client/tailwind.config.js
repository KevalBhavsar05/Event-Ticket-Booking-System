import tailwindcssAnimate from 'tailwindcss-animate';

const oklchVar = (name) =>
  `color-mix(in oklch, var(${name}) calc(<alpha-value> * 100%), transparent)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: {
        '2xl': '1320px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      colors: {
        border: oklchVar('--border'),
        input: oklchVar('--input'),
        ring: oklchVar('--ring'),
        background: oklchVar('--background'),
        foreground: oklchVar('--foreground'),
        primary: {
          DEFAULT: oklchVar('--primary'),
          foreground: oklchVar('--primary-foreground'),
        },
        secondary: {
          DEFAULT: oklchVar('--secondary'),
          foreground: oklchVar('--secondary-foreground'),
        },
        destructive: {
          DEFAULT: oklchVar('--destructive'),
          foreground: oklchVar('--destructive-foreground'),
        },
        muted: {
          DEFAULT: oklchVar('--muted'),
          foreground: oklchVar('--muted-foreground'),
        },
        accent: {
          DEFAULT: oklchVar('--accent'),
          foreground: oklchVar('--accent-foreground'),
        },
        popover: {
          DEFAULT: oklchVar('--popover'),
          foreground: oklchVar('--popover-foreground'),
        },
        card: {
          DEFAULT: oklchVar('--card'),
          foreground: oklchVar('--card-foreground'),
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
