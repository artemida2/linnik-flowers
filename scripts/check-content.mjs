#!/usr/bin/env node
/**
 * Не даёт уехать в прод недозаполненному сайту.
 *
 *   npm run check              предупреждает, код возврата 0
 *   npm run check -- --strict  падает, если что-то осталось
 *
 * Смысл: клон под клиента собирается подстановкой, и незаполненное поле
 * выглядит как обычный текст — «__ГОРОД__» в подвале замечают уже клиенты.
 * Пусть лучше об этом скажет сборка.
 *
 * Ниша может добавить свои требования в scripts/content-rules.mjs:
 *
 *   export const forbidden = [{ re: /…/g, what: "…" }]
 *   export const required  = [{ file: "src/…", re: /…/, what: "…" }]
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const STRICT = process.argv.includes("--strict")

const SKIP = new Set(["node_modules", "dist", ".git", "scripts", "public", ".github", "preview"])
const EXT = new Set([".js", ".jsx", ".json", ".html"])

/**
 * Файлы, которые сами реализуют подстановку — токены {name} в них не ошибка,
 * а рабочий код. Проверять их означало бы вечное ложное срабатывание.
 */
const SKIP_FILES = new Set([
  path.join("src", "data", "index.js"),
  path.join("src", "data", "business.schema.json"),
])

/* ------------------------------------------------- базовые правила каркаса */

const forbidden = [
  { re: /__[A-Zа-яА-ЯЁ_ ,.]+__/g, what: "незаполненный плейсхолдер шаблона" },
  {
    re: /\{(name|city|cityIn|phone|address|tagline)\}/g,
    what: "неподставленный токен {…}",
    // Это шаблоны-источники: токены в них не ошибка, а смысл существования.
    // Подставляются они в src/data/index.js уже во время работы страницы.
    skip: [path.join("src", "data", "niche.js"), path.join("src", "data", "seo.json")],
  },
  { re: /\+7 \(000\) 000-00-00|\+?70{10,}/g, what: "нулевой телефон" },
  { re: /\bREPLACE\b/g, what: "метка REPLACE" },
  { re: /\bLorem ipsum\b/gi, what: "рыба Lorem ipsum" },
  { re: /\bnoindex\b/g, what: "noindex — страница закрыта от поиска" },
]

/** Поля business.json, без которых сайт нельзя показывать клиенту. */
const REQUIRED_FIELDS = ["slug", "name", "tagline", "city", "cityIn", "address", "phone"]

/* ------------------------------------------------------ правила ниши */

let nicheForbidden = []
let nicheRequired = []

const rulesPath = path.join(ROOT, "scripts", "content-rules.mjs")
if (existsSync(rulesPath)) {
  const mod = await import(pathToFileURL(rulesPath).href)
  nicheForbidden = mod.forbidden ?? []
  nicheRequired = mod.required ?? []
}

/* ------------------------------------------------------------ обход файлов */

const files = []
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) walk(full)
    else if (EXT.has(path.extname(entry))) files.push(full)
  }
}
walk(path.join(ROOT, "src"))
for (const f of ["index.html"]) {
  const full = path.join(ROOT, f)
  if (existsSync(full)) files.push(full)
}

/* ------------------------------------------------------------- проверки */

const problems = []

for (const file of files) {
  const rel = path.relative(ROOT, file)
  if (SKIP_FILES.has(rel)) continue
  const text = readFileSync(file, "utf8")
  for (const rule of [...forbidden, ...nicheForbidden]) {
    if (rule.skip?.includes(rel)) continue
    // Регулярки с /g несут состояние между вызовами — сбрасываем перед каждым файлом.
    rule.re.lastIndex = 0
    const hits = text.match(rule.re)
    if (hits) problems.push({ kind: "found", what: rule.what, file: path.relative(ROOT, file), count: hits.length })
  }
}

const businessPath = path.join(ROOT, "src", "data", "business.json")
if (!existsSync(businessPath)) {
  problems.push({ kind: "missing", what: "src/data/business.json — данные клиента", file: "src/data" })
} else {
  const business = JSON.parse(readFileSync(businessPath, "utf8"))
  for (const field of REQUIRED_FIELDS) {
    const value = business[field]
    if (typeof value !== "string" || !value.trim()) {
      problems.push({ kind: "missing", what: `business.json: поле «${field}» не заполнено`, file: "src/data/business.json" })
    }
  }
  // Предложный падеж — самая частая тихая ошибка клона: «салон в Кострома».
  if (business.city && business.cityIn && business.city === business.cityIn) {
    problems.push({
      kind: "missing",
      what: `business.json: cityIn совпадает с city («в ${business.city}») — нужен предложный падеж`,
      file: "src/data/business.json",
    })
  }
}

for (const req of [...nicheRequired]) {
  const full = path.join(ROOT, req.file)
  const text = existsSync(full) ? readFileSync(full, "utf8") : ""
  if (!req.re.test(text)) {
    problems.push({ kind: "missing", what: `${req.what} (${req.file})`, file: req.file })
  }
}

/* --------------------------------------------------------------- вывод */

console.log("\n  Проверка содержимого\n")

const missing = problems.filter((p) => p.kind === "missing")
const found = problems.filter((p) => p.kind === "found")

for (const m of missing) console.log(`  ✗ ${m.what}`)

if (found.length) {
  const byWhat = new Map()
  for (const f of found) byWhat.set(f.what, (byWhat.get(f.what) ?? 0) + f.count)
  for (const [what, count] of byWhat) console.log(`  ! ${what} — ${count} шт.`)
  console.log(`\n  Файлы: ${[...new Set(found.map((f) => f.file))].join(", ")}`)
}

if (!problems.length) {
  console.log("  ✓ всё заполнено\n")
  process.exit(0)
}

if (STRICT) {
  console.log("\n  Режим --strict: сборка остановлена. Заполните данные и повторите.\n")
  process.exit(1)
}

console.log(
  "\n  Это сборка шаблона, поэтому предупреждение, а не ошибка.\n" +
    "  Перед публикацией клиентского сайта: npm run check -- --strict\n",
)
