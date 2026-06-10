/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: { claude: '#3b82f6', gpt: '#22c55e', gemma: '#f97316', npc: '#6b7280' },
    },
  },
  plugins: [],
};
