import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

/**
 * base для GitHub Pages вычисляется автоматически.
 *
 *  - локально (dev / preview)            -> '/'
 *  - CI, репозиторий user/repo-name      -> '/repo-name/'
 *  - CI, репозиторий user/user.github.io -> '/'
 *
 * Руками ничего править не нужно: GITHUB_REPOSITORY подставляют сами Actions.
 * Если сайт живёт на своём домене (CNAME) — выставьте BASE_PATH=/ в workflow.
 */
function resolveBase() {
  if (process.env.BASE_PATH) return process.env.BASE_PATH
  const repo = process.env.GITHUB_REPOSITORY?.split('/')[1]
  if (!repo) return '/'
  if (repo.endsWith('.github.io')) return '/'
  return `/${repo}/`
}

/**
 * Вставляет <link rel="preload"> для шрифтовых подмножеств, которыми набрана
 * страница.
 *
 * Зачем: без предзагрузки браузер узнаёт о шрифте только когда дойдёт до CSS.
 * Замер на медленном 4G с четырёхкратным замедлением процессора: LCP
 * 1625 -> 1483 мс.
 *
 * Чего это НЕ чинит: CLS так и остался 0,07. Chrome списывает сдвиг на
 * подмену шрифта, но с предзагрузкой шрифты лежат в кэше задолго до отрисовки
 * текста — значит причина в другом, скорее всего в том, что страница целиком
 * рисуется на клиенте. Не тратьте время, повторяя эту попытку.
 *
 * Руками пути не пропишешь: Vite добавляет к именам файлов хеш содержимого.
 * Поэтому имена берутся из бандла на этапе сборки.
 *
 * @param {string[]} subsets Куски имён файлов, например ["cyrillic-wght"].
 */
function preloadFonts(subsets) {
  return {
    name: 'preload-fonts',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html
        const files = Object.keys(ctx.bundle).filter(
          (name) => name.endsWith('.woff2') && subsets.some((s) => name.includes(s)),
        )
        return {
          html,
          tags: files.map((file) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              // crossorigin обязателен даже для своего домена: без него
              // браузер скачает файл второй раз, уже для CSS.
              crossorigin: '',
              href: `${resolveBase()}${file}`,
            },
            injectTo: 'head-prepend',
          })),
        }
      },
    },
  }
}

export default defineConfig({
  base: resolveBase(),
  plugins: [
    react(),
    tailwindcss(),
    // Только кириллица: латинские подмножества на русской странице почти
    // не используются, а каждый лишний preload отнимает канал у главного.
    preloadFonts(['cyrillic-wght']),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    // Ассеты лендинга маленькие — inline'им иконки, чтобы убрать лишние запросы.
    assetsInlineLimit: 4096,
    // Vite 8 собирает на rolldown; ручное разбиение чанков лендингу не нужно —
    // одна страница, один бандл, меньше запросов.
    target: 'es2022',
  },
})
