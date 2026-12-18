import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // FitCart 브랜드 컬러: 채도를 낮춘 차분한 하늘색
        brand: {
          DEFAULT: '#3CC7D6', // 기본 포인트: 상큼한 아쿠아
          dark: '#11A0B4', // 진한 텍스트·그라데이션 끝색
          soft: '#E6F9FB', // 연한 배경
          light: '#A3EBF3', // 장식용 보조색
        },
        ink: {
          DEFAULT: '#14333C', // 짙은 청록 텍스트 (회색기 없음)
          muted: '#4F7A84',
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
        card: '0 4px 20px -10px rgba(31, 42, 51, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
