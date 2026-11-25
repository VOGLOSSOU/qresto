import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1A5C2A',
          light: '#2E7D40',
          dark: '#0F3D1A',
          surface: '#EEF5F0',
        },
        accent: {
          DEFAULT: '#F4521E',
          accessible: '#C23B10',
          hover: '#A8310C',
        },
        background: '#F7F7F7',
        surface: {
          DEFAULT: '#FFFFFF',
          grey: '#F0F0F0',
        },
        'text-primary': '#1A1A1A',
        'text-secondary': '#6B6B6B',
        'text-light': '#AAAAAA',
        'text-on-primary': '#FFFFFF',
        border: '#E0E0E0',
        divider: '#F0F0F0',
        success: '#2E7D32',
        error: '#D32F2F',
        warning: '#F9A825',
        info: '#0277BD',
        status: {
          pending: '#9E9E9E',
          confirmed: '#1565C0',
          preparing: '#F57C00',
          ready: '#388E3C',
          delivering: '#F57C00',
          delivered: '#1A5C2A',
          completed: '#1A5C2A',
          cancelled: '#D32F2F',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      fontSize: {
        'display-large': ['32px', { lineHeight: '1.2', fontWeight: '700' }],
        'display-medium': ['28px', { lineHeight: '1.25', fontWeight: '700' }],
        'headline-large': ['24px', { lineHeight: '1.3', fontWeight: '600' }],
        'headline-medium': ['20px', { lineHeight: '1.35', fontWeight: '600' }],
        'title-large': ['18px', { lineHeight: '1.4', fontWeight: '600' }],
        'title-medium': ['16px', { lineHeight: '1.45', fontWeight: '500' }],
        'body-large': ['16px', { lineHeight: '1.5', fontWeight: '400' }],
        'body-medium': ['14px', { lineHeight: '1.5', fontWeight: '400' }],
        'body-small': ['12px', { lineHeight: '1.5', fontWeight: '400' }],
        'label-large': ['14px', { lineHeight: '1.4', fontWeight: '600' }],
        'label-small': ['11px', { lineHeight: '1.35', fontWeight: '500' }],
      },
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        xxl: '32px',
        xxxl: '48px',
        sidebar: '260px',
        navbar: '64px',
      },
      maxWidth: {
        content: '1280px',
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 3px rgba(0,0,0,0.08)',
        md: '0 4px 12px rgba(0,0,0,0.10)',
        lg: '0 8px 24px rgba(0,0,0,0.12)',
        toast: '0 8px 32px rgba(0,0,0,0.18)',
      },
      transitionTimingFunction: {
        'sheet-in': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
