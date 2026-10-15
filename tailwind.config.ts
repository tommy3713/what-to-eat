import type { Config } from 'tailwindcss'

// 色彩一律用語意 token（見 CLAUDE.md「色彩」），元件內不得寫死 hex。
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2F5D50',
          pressed: '#284F44',
          tint: '#E3ECE8',
        },
        accent: '#E9B44C',
        bg: '#F4F6F1',
        surface: '#FFFFFF',
        border: '#E4E7E0',
        text: '#1B2421',
        muted: '#5E6B64',
        chip: '#F0F2EC',
        soft: '#E9ECE5',
        divider: '#EEF0EA',
        // 狀態色：DEFAULT＝點、soft＝底、ink＝字
        danger: { DEFAULT: '#C23B3B', soft: '#FDECEC', ink: '#A12626' },
        warn: { DEFAULT: '#D9731A', soft: '#FFF1DF', ink: '#8A4A00' },
        ok: { DEFAULT: '#2E8B57', soft: '#E6F4EC', ink: '#1C6B41' },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', '"PingFang TC"', 'system-ui', 'sans-serif'],
      },
      spacing: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
      },
    },
  },
  plugins: [],
} satisfies Config
