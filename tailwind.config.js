/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8F6F2',
        sand: '#EEEAE3',
        ink: '#1C1C1C',
        muted: '#77736D',
        accent: {
          DEFAULT: '#A58B6A',
          dark: '#8A7253',
          light: '#C6B39A',
          soft: '#EFE8DD',
        },
        line: '#E5E0D8',
        success: '#3F6B4F',
        danger: '#A14A42',
      },
      fontFamily: {
        sans: ['Inter', 'Cairo', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        arabic: ['Cairo', 'Inter', 'sans-serif'],
        display: ['Inter', 'Cairo', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 60px -32px rgba(28, 28, 28, 0.28)',
        card: '0 12px 36px -24px rgba(28, 28, 28, 0.35)',
        float: '0 24px 70px -28px rgba(28, 28, 28, 0.35)',
      },
      letterSpacing: {
        luxe: '0.22em',
      },
      animation: {
        'fade-up': 'fadeUp .65s cubic-bezier(.2,.65,.3,1) both',
        'fade-in': 'fadeIn .35s ease both',
        'slide-in': 'slideIn .35s cubic-bezier(.2,.65,.3,1) both',
        shimmer: 'shimmer 1.7s linear infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(-18px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-700px 0' },
          '100%': { backgroundPosition: '700px 0' },
        },
      },
    },
  },
  plugins: [],
}
