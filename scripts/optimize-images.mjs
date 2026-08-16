#!/usr/bin/env node
/**
 * Пережимает исходники изображений в WebP и раскладывает в public/img/.
 *
 *   node scripts/optimize-images.mjs <папка-с-исходниками>
 *
 * Зачем отдельный шаг: генераторы отдают PNG по два мегабайта, а лендинг
 * с такими картинками не влезает ни в бюджет LCP, ни в лимит 16 МБ,
 * при котором превью открывается как Artifact.
 *
 * Что с чем сопоставляется — в manifest.mjs рядом с этим файлом. Там же
 * задаются ширина, обрезка и качество для каждого слота.
 */

import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import sharp from "sharp"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const OUT = path.join(ROOT, "public", "img")

const srcDir = path.resolve(process.argv[2] ?? ".")
if (!existsSync(srcDir)) {
  console.error(`\n  ✗ Нет папки с исходниками: ${srcDir}\n`)
  process.exit(1)
}

const manifestPath = path.join(ROOT, "scripts", "manifest.mjs")
if (!existsSync(manifestPath)) {
  console.error(`\n  ✗ Нет ${manifestPath} — в нём описано, какой файл в какой слот.\n`)
  process.exit(1)
}
const { images } = await import(pathToFileURL(manifestPath).href)

mkdirSync(OUT, { recursive: true })

let total = 0
for (const item of images) {
  const src = path.join(srcDir, item.from)
  if (!existsSync(src)) {
    console.log(`  ! пропущен, нет исходника: ${item.from}`)
    continue
  }

  let pipeline = sharp(src)

  if (item.aspect) {
    // Обрезаем по центру внимания, а не по геометрическому центру: у этих
    // кадров смысловая часть смещена, и середина отрезала бы именно её.
    const meta = await pipeline.metadata()
    const targetH = Math.round(meta.width / item.aspect)
    const height = Math.min(targetH, meta.height)
    const width = Math.round(height * item.aspect)
    pipeline = pipeline.extract({
      left: Math.round(((meta.width - width) * (item.focusX ?? 0.5))),
      top: Math.round((meta.height - height) * (item.focusY ?? 0.5)),
      width,
      height,
    })
  }

  const info = await pipeline
    .resize({ width: item.width, withoutEnlargement: true })
    .webp({ quality: item.quality ?? 80, effort: 6 })
    .toFile(path.join(OUT, `${item.to}.webp`))

  const before = statSync(src).size
  total += info.size
  console.log(
    `  ${item.to.padEnd(14)} ${String(info.width).padStart(4)}x${String(info.height).padEnd(4)} ` +
      `${(before / 1024 / 1024).toFixed(2)} МБ -> ${(info.size / 1024).toFixed(0)} кБ`,
  )
}

console.log(`\n  Итого в public/img: ${(total / 1024).toFixed(0)} кБ\n`)
