/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        vgn: {
          lime: '#c0df16',
          'lime-hover': '#d2f028',
          'lime-dim': 'rgba(192, 223, 22, 0.14)',
          bg: '#000000',
          panel: '#141414',
          card: '#1b1b1b',
          elevated: '#242424',
          keycap: '#262626',
          border: 'rgba(255, 255, 255, 0.09)',
          'border-strong': 'rgba(255, 255, 255, 0.18)',
        },
        obsidian: {
          950: '#000000',
          900: '#141414',
          850: '#1b1b1b',
          800: '#242424',
          700: '#333333',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Cascadia Code"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'vgn-glow': '0 0 18px rgba(192, 223, 22, 0.28)',
        'vgn-glow-sm': '0 0 10px rgba(192, 223, 22, 0.22)',
      },
    },
  },
  plugins: [],
};
