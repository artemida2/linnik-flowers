#!/usr/bin/env node
/**
 * Собирает сайт в ОДИН самодостаточный HTML — для показа на утверждение.
 *
 *   npm run preview:file            -> preview/<имя-проекта>.html
 *   npm run preview:file -- --open  -> и открыть в браузере
 *
 * Зачем отдельно от обычной сборки: превью публикуется как Artifact, а там
 * работает жёсткий CSP — никаких внешних запросов. Поэтому JS, CSS, шрифты
 * и картинки уезжают внутрь файла как data-URI. Плюс это способ показать
 * заказчику живой сайт с анимациями, не заводя репозиторий и не ожидая CI.
 *
 * Ограничение: страница целиком должна остаться в пределах 16 МБ.
 */

import { execSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = path.join(ROOT, "dist")
const OUT_DIR = path.join(ROOT, "preview")

const LIMIT_MB = 16

const MIME = {
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
}

/** Путь из HTML или CSS («/assets/x.woff2», «./assets/x.woff2») → файл в dist. */
function resolveAsset(ref) {
  const clean = ref.split("?")[0].split("#")[0]
  if (!clean || clean.startsWith("data:")) return null
  const rel = clean.replace(/^https?:\/\/[^/]+/, "").replace(/^[./]+/, "")
  const full = path.join(DIST, rel)
  return existsSync(full) ? full : null
}

function toDataUri(file) {
  const mime = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream"
  return `data:${mime};base64,${readFileSync(file).toString("base64")}`
}

console.log("\n  Сборка…")
execSync("npm run build", { cwd: ROOT, stdio: "inherit" })

let html = readFileSync(path.join(DIST, "index.html"), "utf8")

// Предзагрузки не нужны: всё содержимое будет внутри файла.
html = html.replace(/<link[^>]+rel="(?:modulepreload|prefetch|preload)"[^>]*>\s*/g, "")

html = html.replace(/<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (m, href) => {
  const file = resolveAsset(href)
  if (!file) return m
  const css = readFileSync(file, "utf8").replace(/url\((['"]?)([^'")]+)\1\)/g, (um, _q, ref) => {
    const asset = resolveAsset(ref)
    return asset ? `url("${toDataUri(asset)}")` : um
  })
  return `<style>${css}</style>`
})

html = html.replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g, (m, pre, src, post) => {
  const file = resolveAsset(src)
  if (!file) return m
  // crossorigin на инлайн-скрипте бессмысленен и роняет валидацию.
  const attrs = `${pre} ${post}`.replace(/\scrossorigin(=("[^"]*"|'[^']*'))?/g, "").trim()
  // Литерал </script> внутри кода закрыл бы тег раньше времени.
  const js = readFileSync(file, "utf8").replace(/<\/script>/gi, "<\\/script>")
  return `<script ${attrs}>${js}</script>`
})

// Картинки, оставшиеся ссылками в разметке.
html = html.replace(/(<(?:img|source)[^>]+(?:src|srcset)=")([^"]+)(")/g, (m, pre, ref, post) => {
  const file = resolveAsset(ref)
  return file ? `${pre}${toDataUri(file)}${post}` : m
})

/**
 * Картинки из public/img подставляются в рантайме хелпером asset(), поэтому
 * в HTML их путей нет и постобработкой разметки их не поймать. Отдаём карту
 * «имя файла -> data-URI» в глобальную переменную: asset() смотрит в неё
 * первым делом, а в обычной сборке её просто нет.
 */
const imgDir = path.join(DIST, "img")
if (existsSync(imgDir)) {
  const map = Object.fromEntries(
    readdirSync(imgDir).map((file) => [file, toDataUri(path.join(imgDir, file))]),
  )
  html = html.replace(
    /<\/head>/,
    `<script>window.__INLINE_ASSETS__=${JSON.stringify(map)}</script></head>`,
  )
}

// Иконка вкладки: лежит в public/, относительный путь из папки preview не
// разрешается, и в консоли появляется ERR_FILE_NOT_FOUND.
html = html.replace(/(<link[^>]+rel="icon"[^>]+href=")([^"]+)(")/g, (m, pre, ref, post) => {
  const file = resolveAsset(ref)
  return file ? `${pre}${toDataUri(file)}${post}` : m
})

// og:image в одиночном файле бесполезен — превью ссылки берётся с сервера,
// а не из локального HTML. Убираем, чтобы не мусорить ошибкой в консоли.
html = html.replace(/\s*<meta\s+property="og:image"[^>]*>/g, "")

mkdirSync(OUT_DIR, { recursive: true })
const name = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).name || "preview"
const outFile = path.join(OUT_DIR, `${name}.html`)
writeFileSync(outFile, html)

/**
 * Вариант для публикации как Artifact: там содержимое файла оборачивают
 * в собственный каркас документа, поэтому свои <!doctype>, <html>, <head>
 * и <body> отдавать нельзя — получится документ внутри документа.
 * Оставляем заголовок, стили, содержимое body и скрипты.
 */
const pick = (re) => html.match(re)?.[1] ?? ""
const SCRIPT_RE = /<script[\s\S]*?<\/script>/g

/* Скрипты собираются со всего документа, а не из body: Vite кладёт модуль
   приложения в <head>, и выборка «только body» вырезала бы весь React —
   страница открывалась бы пустой. Из body их при этом убираем, иначе
   те, что там были, попали бы в файл дважды. */
const scripts = html.match(SCRIPT_RE) ?? []
const bodyInner = pick(/<body[^>]*>([\s\S]*?)<\/body>/).replace(SCRIPT_RE, "")

const artifact = [
  `<title>${pick(/<title>([\s\S]*?)<\/title>/)}</title>`,
  ...(html.match(/<style>[\s\S]*?<\/style>/g) ?? []),
  bodyInner,
  ...scripts,
].join("\n")

if (!scripts.length) {
  console.log("\n  ✗ В artifact-варианте не осталось скриптов — страница будет пустой.\n")
  process.exit(1)
}

const artifactFile = path.join(OUT_DIR, `${name}.artifact.html`)
writeFileSync(artifactFile, artifact)

const bytes = Buffer.byteLength(html)
const leftovers = (html.match(/(?:src|href)="[^"]*(?:assets|img)\//g) ?? []).length

console.log(`\n  ${outFile}`)
console.log(`  ${artifactFile}  (для публикации как Artifact)`)
console.log(`  размер: ${(bytes / 1024 / 1024).toFixed(2)} МБ из ${LIMIT_MB} МБ`)
console.log(
  leftovers === 0
    ? "  внешних запросов: нет — годится для Artifact"
    : `  ! осталось внешних ссылок: ${leftovers} — в Artifact они не загрузятся`,
)

if (bytes > LIMIT_MB * 1024 * 1024) {
  console.log("\n  ✗ Больше лимита Artifact. Пережмите картинки или вынесите тяжёлое.\n")
  process.exit(1)
}

if (process.argv.includes("--open")) {
  const cmd = process.platform === "win32" ? "start ''" : process.platform === "darwin" ? "open" : "xdg-open"
  execSync(`${cmd} "${outFile}"`, { shell: true })
}

console.log()
