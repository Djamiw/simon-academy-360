import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)',
  			xl: 'calc(var(--radius) + 6px)',
  			'2xl': 'calc(var(--radius) + 14px)',
  			'3xl': 'calc(var(--radius) + 26px)'
  		},
  		colors: {
  			academy: {
  				bg: 'rgb(var(--ac-bg) / <alpha-value>)',
  				deep: 'rgb(var(--ac-deep) / <alpha-value>)',
  				surface: 'rgb(var(--ac-surface) / <alpha-value>)',
  				surface2: 'rgb(var(--ac-surface-2) / <alpha-value>)',
  				accent: 'rgb(var(--ac-accent) / <alpha-value>)',
  				accentSoft: 'rgb(var(--ac-accent-soft) / <alpha-value>)',
  				accentDeep: 'rgb(var(--ac-accent-deep) / <alpha-value>)',
  				fg: 'rgb(var(--ac-fg) / <alpha-value>)',
  				muted: 'rgb(var(--ac-muted) / <alpha-value>)'
  			},
  			ink: '#060D0B',
  			forest: {
  				950: '#071110',
  				900: '#091612',
  				850: '#0D1F1A',
  				800: '#122A24',
  				700: '#1B3B32',
  				600: '#245044',
  				500: '#2F6656'
  			},
  			gold: {
  				DEFAULT: '#F1C67F',
  				soft: '#F8E3BC',
  				deep: '#C79A4E'
  			},
  			ivory: '#FAF6EB',
  			mist: '#CCD7D1',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		fontFamily: {
  			heading: ['var(--ac-font-display)', 'Georgia', 'serif'],
  			display: ['var(--ac-font-display)', 'Georgia', 'serif'],
  			body: ['var(--ac-font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  			sans: ['var(--ac-font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  			data: ['var(--ac-font-data)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  			mono: ['var(--font-mono)']
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			},
  			'slow-zoom': {
  				'0%': { transform: 'scale(1)' },
  				'100%': { transform: 'scale(1.08)' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			'slow-zoom': 'slow-zoom 22s ease-out forwards'
  		}
  	}
  },
  plugins: [animate],
}
