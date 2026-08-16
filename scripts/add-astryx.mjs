#!/usr/bin/env node
/**
 * Подключение Astryx (StyleX) к текущему проекту.
 *
 * Запускать ТОЛЬКО когда конкретному компоненту действительно нужны
 * StyleX-токены или тема, которых нет в связке Tailwind + shadcn/ui.
 * По умолчанию Astryx в проекте не нужен.
 *
 *   node scripts/add-astryx.mjs
 */

import { execSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { createInterface } from "node:readline/promises"
import { stdin, stdout } from "node:process"

const DEPS = [
  "@astryxdesign/core",
  "@astryxdesign/theme-neutral",
  "@stylexjs/stylex",
]
const DEV_DEPS = ["@astryxdesign/cli"]

function run(cmd) {
  console.log(`\n  $ ${cmd}`)
  execSync(cmd, { stdio: "inherit" })
}

const rl = createInterface({ input: stdin, output: stdout })

console.log(`
  Astryx = StyleX. Это вторая система стилизации рядом с Tailwind.

  Правило проекта: на ОДНОМ компоненте — одна система. Astryx и
  Tailwind-классы вместе не смешиваются, иначе получаются два
  конкурирующих источника правды по стилям.

  Ставим, только если нужный компонент действительно нельзя собрать
  на Tailwind + shadcn/ui.
`)

const answer = (await rl.question("  Продолжить? [y/N] ")).trim().toLowerCase()
rl.close()

if (answer !== "y" && answer !== "yes" && answer !== "д") {
  console.log("\n  Отменено.\n")
  process.exit(0)
}

if (!existsSync("package.json")) {
  console.error("\n  package.json не найден — запускайте из корня проекта.\n")
  process.exit(1)
}

run(`npm install ${DEPS.join(" ")}`)
run(`npm install -D ${DEV_DEPS.join(" ")}`)
run("npx astryx init")
run("npx @astryxdesign/cli init --features agents --agent claude")

const viteConfig = readFileSync("vite.config.js", "utf8")
const hasStylexPlugin = /stylex/i.test(viteConfig)

console.log(`
  Готово.

  Что проверить дальше:
   ${hasStylexPlugin ? "•" : "❗"} vite.config.js ${
     hasStylexPlugin
       ? "уже упоминает StyleX-плагин."
       : "НЕ содержит StyleX-плагин. StyleX компилируется на сборке, поэтому\n     без плагина стили просто не появятся. Сверьтесь с тем, что положил\n     `npx astryx init`, и допишите плагин в vite.config.js."
   }
   • Отметьте в DESIGN.md, какие именно компоненты живут на Astryx —
     чтобы через месяц не гадать, почему один блок стилизован иначе.
   • Не добавляйте Tailwind-классы в эти компоненты.
`)
