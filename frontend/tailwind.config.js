/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gym: {
          bg: '#09090b',
          card: '#18181b',
          border: '#27272a',
          hover: '#27272a',
          muted: '#71717a'
        }
      }
    },
  },
  plugins: [],
}
