import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { g: '#16A34A', d: '#D4B678', b: '#FEF3C7' },
    },
  },
  plugins: [],
}
export default config