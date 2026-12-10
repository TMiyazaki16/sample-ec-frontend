import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

// なぜ vite.config を merge するか:
// エイリアス `@` と auto-import（ref / computed / watch 等）を本番ビルドと揃えるため。
// ストアやコンポーネントは auto-import 前提で書かれており、プラグイン無しでは動かない。
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['tests/unit/**/*.spec.ts'],
      setupFiles: ['tests/unit/setup.ts'],
      // Vuetify は CSS を import するため、依存をインライン変換させる
      server: { deps: { inline: ['vuetify'] } },
      restoreMocks: true,
    },
  }),
)
