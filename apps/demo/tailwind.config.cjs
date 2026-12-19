const path = require('path');
module.exports = {
  presets: [require('@viraam/ui/tailwind-preset.cjs')],
  content: [path.join(__dirname, 'index.html'), path.join(__dirname, 'src/**/*.{ts,tsx}'), path.join(__dirname, '../../packages/ui/src/**/*.{ts,tsx}'), path.join(__dirname, '../*/src/**/*.{ts,tsx}')],
};
