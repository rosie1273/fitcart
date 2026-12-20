import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // FitCart 브랜드 컬러: 연한 민트 아쿠아
        brand: {
          DEFAULT: '#8ED3DB', // 기본 포인트
          dark: '#3E9AA8', // 진한 텍스트·그라데이션 끝색 (글씨로 쓰여도 읽히도록 유지)
          soft: '#F5FBFC', // 연한 배경
          light: '#D6F1F4', // 장식용 보조색
        },
        ink: {
          DEFAULT: '#2F4F57', // 본문 텍스트 (읽기 쉽게 진하게 유지)
          muted: '#6E8D94',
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
