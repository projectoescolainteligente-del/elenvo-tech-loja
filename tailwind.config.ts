import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './admin/index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: 'rgb(var(--brand-primary-rgb) / <alpha-value>)',
        charcoal: 'color-mix(in srgb, rgb(var(--brand-primary-rgb)) 88%, white)',
        ivory: 'rgb(var(--brand-secondary-rgb) / <alpha-value>)',
        stoneSoft: 'rgb(var(--brand-surface-rgb) / <alpha-value>)',
        gold: {
          DEFAULT: 'rgb(var(--brand-accent-rgb) / <alpha-value>)',
          light: 'color-mix(in srgb, rgb(var(--brand-accent-rgb)) 72%, white)',
          dark: 'color-mix(in srgb, rgb(var(--brand-accent-rgb)) 76%, black)',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 50px -15px rgba(10, 10, 11, 0.12)',
        gold: '0 8px 30px -8px rgb(var(--brand-accent-rgb) / 0.35)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        shimmer: 'shimmer 1.8s infinite linear',
      },
    },
  },
  plugins: [],
} satisfies Config;
