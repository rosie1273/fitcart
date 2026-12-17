import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // FitCart 브랜드 컬러 (트렌디 핑크 포인트 + 잉크 톤 텍스트)
        brand: {
          DEFAULT: '#FF4F8B',
          dark: '#E8367A',
          soft: '#FFE8F0',
          mint: '#2BC4A0',
        },
        ink: {
          DEFAULT: '#1F1A1D',
          muted: '#6B6066',
        },
      },
      fontFamily: {
        sans: [
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'Apple SD Gothic Neo',
          'Malgun Gothic',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 4px 24px -8px rgba(31, 26, 29, 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
