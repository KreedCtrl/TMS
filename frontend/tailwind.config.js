/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        header: '#ffffff',
        background: '#f4f5f7',
        primary: '#0052cc',
        secondary: '#5e6c84',
        danger: '#de350b',
        warning: '#ffab00',
        success: '#006644',
        border: '#dfe1e6',
      },
      fontSize: {
        'xxs': '0.65rem',
      }
    },
  },
  plugins: [],
}