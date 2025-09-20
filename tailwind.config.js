/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",   // all HTML/TS inside src
    "./*.html"                // include HTML files in the root folder
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
