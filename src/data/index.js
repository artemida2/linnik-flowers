/**
 * ============================================================================
 * СБОРКА ДАННЫХ: ниша + конкретный бизнес
 * ============================================================================
 *
 * Секции импортируют только отсюда. Прямые импорты niche.js или business.json
 * из компонентов запрещены — иначе слои перемешаются и клон перестанет
 * собираться подстановкой.
 *
 *   niche.js       — то, что одинаково у всех бизнесов ниши. Правится один раз,
 *                    при сборке нишевого шаблона.
 *   business.json  — то, что отличает конкретного клиента. Правится клон-скриптом.
 *   этот файл      — склеивает одно с другим и отдаёт секциям готовое.
 *
 * В текстах ниши можно ставить плейсхолдеры {name}, {city}, {cityIn}, {phone},
 * {address} — они подставляются здесь.
 */

import business from "./business.json"
import seoTemplates from "./seo.json"
import * as niche from "./niche"

/* ----------------------------------------------------------- подстановки */

const TOKENS = {
  name: business.name,
  city: business.city,
  cityIn: business.cityIn,
  phone: business.phone,
  address: business.address,
  tagline: business.tagline,
}

/** Подставляет {token} в строке. Незнакомый токен оставляет как есть — видно в вёрстке. */
export function fill(value) {
  if (typeof value !== "string") return value
  return value.replace(/\{(\w+)\}/g, (whole, key) => TOKENS[key] ?? whole)
}

/**
 * Путь к файлу из public/img с учётом базового пути сборки.
 *
 * На GitHub Pages сайт лежит не в корне домена, а в /<репозиторий>/, поэтому
 * «/img/hero.webp» там ведёт в никуда. BASE_URL Vite подставляет сам.
 *
 * Ветка с __INLINE_ASSETS__ нужна одностраничному превью: там весь сайт лежит
 * одним файлом, внешние запросы запрещены, и scripts/preview.mjs подкладывает
 * сюда карту «имя файла -> data-URI». В обычной сборке её просто нет.
 */
export const asset = (file) =>
  globalThis.__INLINE_ASSETS__?.[file] ?? `${import.meta.env.BASE_URL}img/${file}`

/** Рекурсивно прогоняет fill по строкам внутри объектов и массивов. */
function fillDeep(value) {
  if (typeof value === "string") return fill(value)
  if (Array.isArray(value)) return value.map(fillDeep)
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillDeep(v)]))
  }
  return value
}

/* -------------------------------------------------------------- контакты */

const digits = (s) => String(s ?? "").replace(/\D/g, "")

/**
 * Ссылки собираются из телефона и юзернеймов, а не хранятся отдельно:
 * иначе при смене номера у клиента остаётся старый tel: в подвале.
 * Пустое поле означает «канала нет» — секция сама решит не рисовать кнопку.
 */
/** Юзернейм или уже готовая ссылка. Приглашения вида t.me/+7910… в юзернейм
    не сворачиваются, поэтому целую ссылку пропускаем как есть. */
const link = (value, base) => {
  if (!value) return null
  const v = String(value).trim()
  if (/^https?:\/\//i.test(v)) return v
  return base + v.replace(/^@/, "")
}

export const contacts = {
  phone: business.phone,
  phoneHref: `tel:+${digits(business.phone)}`,
  whatsapp: business.whatsapp ? `https://wa.me/${digits(business.whatsapp)}` : null,
  telegram: link(business.telegram, "https://t.me/"),
  vk: link(business.vk, "https://vk.com/"),
  /**
   * Куда ведёт главная кнопка. Мессенджер лучше телефона: букет почти всегда
   * требует уточнений, и написать проще, чем звонить. Но у части магазинов
   * WhatsApp не заведён, и тогда кнопка обязана вести хоть куда-то живое,
   * а не в tel: по умолчанию — телефон остаётся последним запасным вариантом.
   */
  get primary() {
    return this.whatsapp ?? this.telegram ?? this.vk ?? this.phoneHref
  },
  email: business.email || null,
  emailHref: business.email ? `mailto:${business.email}` : null,
  mapLink: business.mapLink || null,
  address: business.address,
  addressFull: [business.city, business.address].filter(Boolean).join(", "),
  addressNote: business.addressNote || null,
  hours: business.hours,
}

/* --------------------------------------------------------------- услуги */

/**
 * Клиентские услуги дописываются в конец своей нишевой группы, а если такой
 * группы нет — собираются в отдельную. Порядок важен: типовое идёт первым,
 * потому что за ним и приходят, а специфика бизнеса — уточнение.
 */
function mergeServices() {
  /* У магазина с настоящим прайсом свой каталог замещает нишевый целиком.
     Дописывать реальные позиции к нишевой заготовке нельзя: рядом с
     «Небольшой букет от 1 900 ₽» из шаблона встанет живой «Букет ромашек
     2500 ₽», и половина витрины окажется выдуманной. */
  const base = business.catalog?.length ? business.catalog : niche.services
  const groups = fillDeep(base).map((g, i) => ({ id: g.id ?? `group-${i}`, ...g, items: [...g.items] }))
  const own = []

  for (const extra of business.extraServices ?? []) {
    const target = extra.group && groups.find((g) => g.id === extra.group || g.name === extra.group)
    const item = { name: extra.name, price: extra.price, note: extra.note }
    if (target) target.items.push(item)
    else own.push(item)
  }

  if (own.length) {
    groups.push({ id: "extra", name: "Ещё у нас есть", items: own })
  }
  return groups
}

/* ------------------------------------------------------------- экспорты */

export { business }

/**
 * Факты под первым экраном и условия доставки бизнес замещает целиком,
 * а не дополняет.
 *
 * Причина в том, что это не перечень, а обещания. «Доставка 2 часа» и
 * «гарантия 4 дня» в нишевом слое — заготовка, показывающая формат; если
 * конкретный магазин так не работает, дописать к ней свою строку мало,
 * потому что чужая остаётся на странице и становится враньём от его имени.
 * Поэтому здесь замещение, а у услуг — дополнение: услуги перечисляют,
 * что есть, и лишняя строка там ничего не обещает.
 */
/**
 * Точечная замена нишевых текстов под конкретный бизнес.
 *
 * Нишевый слой написан утверждениями: «доставка 2 часа», «цена в каталоге —
 * цена на кассе». Для ниши это образец тона, но на сайте конкретного магазина
 * это уже обещание от его имени. Если магазин так не работает, строку нужно
 * не дополнить, а заменить — иначе сайт врёт за клиента.
 *
 * Сюда попадает только то, что действительно различается: заголовок, лид
 * и seo. Остальное (процесс, вопросы, поводы) остаётся нишевым — это описание
 * того, как в принципе устроена работа с цветами, и оно верно для всех.
 */
const overrides = business.nicheOverrides ?? {}

export const hero = fillDeep({
  ...niche.hero,
  ...(overrides.hero ?? {}),
  ...(business.facts?.length ? { facts: business.facts } : {}),
})
export const about = fillDeep(niche.about)
export const process = fillDeep(niche.process)
export const services = mergeServices()

/* Коллекции этой ниши. Проходят через тот же fillDeep, поэтому {city}
   и {address} внутри них подставляются наравне с остальными текстами. */
export const occasions = fillDeep(niche.occasions)
export const delivery = fillDeep({
  ...niche.delivery,
  ...(business.delivery ?? {}),
})
export const faq = [...fillDeep(niche.faq), ...(business.extraFaq ?? [])]
export const nav = fillDeep(niche.nav)
export const seo = fillDeep({ ...seoTemplates, ...(overrides.seo ?? {}) })

/** Юридические поля, которые обязаны быть в подвале. */
export const legal = {
  ...business.legal,
  legalName: business.legalName,
  disclaimer: niche.disclaimer ?? null,
}
