/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Enable class-based dark mode
  theme: {
    extend: {
      colors: {
        'dark': {
          900: '#0a0a0a',
          800: '#1a1a1a',
          700: '#2a2a2a',
        },
		// --- NEW SHADCN COLORS (Namespaced with 's-') ---
        's-background': 'hsl(var(--background))',
        's-foreground': 'hsl(var(--foreground))',
        's-card': {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        's-popover': {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        's-primary': {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        's-secondary': {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        's-muted': {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        's-accent': {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        's-destructive': {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        's-border': 'hsl(var(--border))',
        's-input': 'hsl(var(--input))',
        's-ring': 'hsl(var(--ring))',
        // Charts can usually stay as is, or prefix them too
        's-chart-1': 'hsl(var(--chart-1))',
        's-chart-2': 'hsl(var(--chart-2))',
        's-chart-3': 'hsl(var(--chart-3))',
        's-chart-4': 'hsl(var(--chart-4))',
        's-chart-5': 'hsl(var(--chart-5))'
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
	  
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [
    function ({ addUtilities }) {
      addUtilities({
        '.scrollbar-thin': {
          '&::-webkit-scrollbar': {
            width: '6px',
            height: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
          },
          '&::-webkit-scrollbar-thumb': {
            background: 'rgba(168, 85, 247, 0.5)',
            borderRadius: '3px',
          },
          '&::-webkit-scrollbar-thumb:hover': {
            background: 'rgba(168, 85, 247, 0.8)',
          },
        },
        '.scrollbar-thumb-purple-500': {
          '&::-webkit-scrollbar-thumb': {
            background: 'rgb(168, 85, 247)',
          },
        },
        '.scrollbar-thumb-purple-400': {
          '&::-webkit-scrollbar-thumb': {
            background: 'rgb(192, 132, 250)',
          },
        },
        '.scrollbar-track-white\\/5': {
          '&::-webkit-scrollbar-track': {
            background: 'rgba(255, 255, 255, 0.05)',
          },
        },
      });
    },
  ],
}
