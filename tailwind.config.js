/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/data/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ---- Amazonia Acai SF brand palette ----
        amazon: {
          DEFAULT: '#055d2b', // Deep Amazon Green (primary)
          50: '#e6f4ec',
          100: '#c2e5d1',
          400: '#1b8f4a',
          500: '#0a7a3a',
          600: '#055d2b',
          700: '#04481f',
          800: '#033415',
          900: '#02210d',
        },
        toucan: {
          DEFAULT: '#facc15', // Secondary Accent Yellow / Gold
          400: '#fbdb4a',
          500: '#facc15',
          600: '#e0b30a',
        },
        berry: {
          DEFAULT: '#3b0764', // Deep Acai Purple
          400: '#6d28a8',
          500: '#4c0d80',
          600: '#3b0764',
          700: '#2a0449',
        },
        ink: {
          DEFAULT: '#0a0f0d', // Background Dark
          soft: '#121212',
        },
        cream: '#f8fafc', // Off-white text
      },
      fontFamily: {
        display: ['var(--font-display)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'amazon-radial':
          'radial-gradient(ellipse at 50% 0%, rgba(5,93,43,0.55) 0%, rgba(10,15,13,0) 65%)',
        'berry-radial':
          'radial-gradient(ellipse at 50% 100%, rgba(59,7,100,0.6) 0%, rgba(10,15,13,0) 70%)',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.45)',
        toucan: '0 0 0 0 rgba(250,204,21,0.6)',
      },
      keyframes: {
        floatY: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(250,204,21,0.55)' },
          '70%': { boxShadow: '0 0 0 14px rgba(250,204,21,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(250,204,21,0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
      },
      animation: {
        floatY: 'floatY 5s ease-in-out infinite',
        pulseRing: 'pulseRing 2.4s cubic-bezier(0.66, 0, 0, 1) infinite',
        shimmer: 'shimmer 12s ease infinite',
      },
    },
  },
  plugins: [],
};
