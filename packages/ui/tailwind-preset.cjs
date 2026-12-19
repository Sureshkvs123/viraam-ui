const t = require('./tokens.json');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [],
  theme: {
    extend: {
      colors: t.color,
      borderRadius: t.radius,
      boxShadow: t.shadow,
      fontFamily: t.font,
      fontSize: t.typeScale,
    },
  },
};
