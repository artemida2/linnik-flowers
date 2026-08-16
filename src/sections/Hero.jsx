import { useMemo, useState } from "react"
import { AnimatePresence, motion, useMotionValueEvent } from "motion/react"
import { Button } from "@/components/ui/button"
import { FrameScrub } from "@/components/motion/FrameScrub"
import { Magnetic } from "@/components/motion/Magnetic"
import { DURATION, EASE } from "@/lib/motion"
import { asset, contacts, hero } from "@/data"

/**
 * ГЕРОЙ — единственное место на странице, где движение приходит от скролла.
 *
 * Пион раскрывается ровно настолько, насколько человек прокрутил. Дальше
 * по странице анимации только «появился один раз и замер»: если движение
 * продолжается во всех секциях, оно перестаёт что-либо значить.
 *
 * Текст идёт тремя фразами по третям прокрутки, а к концу закрепления
 * их сменяет заголовок с кнопками. Причина простая: три фразы — это
 * настроение, но по настроению нельзя кликнуть. К моменту, когда цветок
 * раскрылся, на экране должно быть действие.
 *
 * ПОЧЕМУ СТУПЕНИ, А НЕ ПЛАВНАЯ ПРОЗРАЧНОСТЬ ПО ПРОГРЕССУ.
 * Напрашивается style={{ opacity: useTransform(progress, …) }}. В motion
 * 13.1.0 так не работает: в DOM попадает только начальное значение.
 * Прозрачность не входит в transformProps, а «принудительной» (см.
 * isForcedMotionValue в motion-dom) становится лишь при layout-проекции —
 * поэтому дальше её обновляет только перерисовка React, которой при скролле
 * не происходит. Трансформы (x, y, scale) при этом живут нормально.
 *
 * Отсюда ступени: прогресс переводится в номер фразы, а смену играет
 * AnimatePresence. Побочно так вышло честнее — перекрёстное затухание
 * с кривой читается мягче линейной прозрачности, а в разметке в каждый
 * момент лежит одна фраза, а не три друг на друге.
 */

const FRAME_COUNT = 48

/** Границы фраз по прогрессу закрепления. Последняя ступень — карточка. */
const STEPS = [0.24, 0.46, 0.66]

/**
 * Затемнение под текстом. Не декор: без подложки белая строка на подсвеченном
 * лепестке подходит вплотную к границе контраста.
 *
 * Слой ровно один и только снизу. Исходный кадр сам по себе тёмный — цветок
 * снят на боке из теней, средняя яркость левой трети около 73 из 255. Второй
 * слой и боковой градиент, нужные прежнему светлому кадру, здесь только
 * забивали бы картинку в грязь, ничего не давая читаемости.
 */
const SCRIM =
  "pointer-events-none absolute inset-0 " +
  "bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--scrim)_34%,transparent),transparent_22%,transparent_46%,color-mix(in_oklab,var(--scrim)_58%,transparent))]"

/**
 * Второй слой — угловой, от нижнего левого угла к верхнему правому.
 *
 * Одной горизонтальной подложки не хватает: раскрывшийся цветок выносит
 * подсвеченный лепесток прямо под заголовок, и там белым по светло-розовому
 * получается 1,3:1 — то есть текста фактически не видно. Поднять общую
 * подложку до нужного уровня значит заглушить и сам цветок, ради которого
 * всё затевалось. Угловой градиент затемняет ровно левый нижний угол, где
 * лежит текст, и сходит на нет к правому верхнему, где цветок.
 */
const SCRIM_CORNER =
  "pointer-events-none absolute inset-0 " +
  "bg-[linear-gradient(to_top_right,color-mix(in_oklab,var(--scrim)_78%,transparent),color-mix(in_oklab,var(--scrim)_30%,transparent)_30%,transparent_58%)]"

function HeroOverlay({ progress, reduced }) {
  const phases = hero.phases
  /* При выключенном движении сразу показываем последнюю ступень: фразы
     без плавной смены — это просто текст, который дёргается на скролле. */
  const [stage, setStage] = useState(reduced ? STEPS.length : 0)
  const [hintShown, setHintShown] = useState(!reduced)

  useMotionValueEvent(progress, "change", (p) => {
    const next = STEPS.findIndex((edge) => p < edge)
    setStage(next === -1 ? STEPS.length : next)
    setHintShown(p < 0.08)
  })

  const cardShown = stage === STEPS.length

  return (
    <div className="absolute inset-0">
      <div aria-hidden="true" className={SCRIM} />
      <div aria-hidden="true" className={SCRIM_CORNER} />

      {/* Третий слой включается вместе с предложением.
          К последней ступени цветок раскрыт полностью и занимает весь кадр
          подсвеченными лепестками — под заголовком остаётся 1,9:1, мимо AA
          даже для крупного текста. Дожимать это градиентами нельзя: они
          затемняют и цветок. Поэтому фотография отступает на шаг ровно тогда,
          когда своё дело уже сделала, — дальше главное не она, а кнопка. */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: cardShown ? 1 : 0 }}
        transition={{ duration: DURATION.base, ease: EASE.out }}
        className="pointer-events-none absolute inset-0 bg-[color-mix(in_oklab,var(--scrim)_45%,transparent)]"
      />

      {/* .on-photo вешается на текст, а не на общий контейнер: кнопки лежат
          на своей заливке, и тень под их подписями выглядит браком печати.

          Текст прижат к низу (mt-auto), а не выровнен по центру: цветок в кадре
          стоит по центру, и текст, поставленный туда же, лёг бы прямо на бутон.
          Внизу слева — тёмный боке-фон, там белым читается без борьбы. */}
      <div className="relative mx-auto flex h-full max-w-6xl flex-col px-5 py-8 sm:px-8 md:py-12">
        <p className="on-photo text-2xs font-medium tracking-[0.24em] text-leaf-foreground/80 uppercase">
          {hero.eyebrow}
        </p>

        {/* Средний ярус: либо настроение, либо предложение — но не оба разом.
            Заголовок лежит в разметке всегда, даже пока он не виден: он h1,
            и выдёргивать его из документа ради анимации нельзя. */}
        <div className="relative mt-auto flex min-h-[12rem] items-end md:min-h-[15rem]">
          <AnimatePresence initial={false}>
            {!cardShown ? (
              <motion.p
                key={stage}
                aria-hidden="true"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: DURATION.base, ease: EASE.out }}
                className="on-photo absolute inset-x-0 max-w-3xl font-display text-headline text-leaf-foreground"
              >
                {phases[stage]}
              </motion.p>
            ) : null}
          </AnimatePresence>

          <motion.div
            animate={{ opacity: cardShown ? 1 : 0, y: cardShown ? 0 : 24 }}
            transition={{ duration: DURATION.base, ease: EASE.out }}
            /* Пока карточка не видна, она не должна ловить фокус: иначе Tab
               уводит на невидимую кнопку. */
            inert={!cardShown}
            className="relative max-w-2xl"
          >
            <h1 className="on-photo font-display text-display text-leaf-foreground">{hero.title}</h1>
            <p className="on-photo mt-5 max-w-lg text-leaf-foreground/85">{hero.lead}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Magnetic>
                <Button size="lg" asChild>
                  <a href={contacts.primary}>{hero.primaryCta.label}</a>
                </Button>
              </Magnetic>
              <Button
                size="lg"
                variant="outline"
                className="border-leaf-foreground/40 text-leaf-foreground hover:bg-leaf-foreground/10 hover:text-leaf-foreground"
                asChild
              >
                <a href={hero.secondaryCta.href}>{hero.secondaryCta.label}</a>
              </Button>
            </div>
          </motion.div>
        </div>

        <motion.p
          animate={{ opacity: hintShown ? 1 : 0 }}
          transition={{ duration: DURATION.fast, ease: EASE.out }}
          className="on-photo mt-7 text-2xs tracking-[0.24em] text-leaf-foreground/70 uppercase"
        >
          {hero.scrollHint}
        </motion.p>
      </div>
    </div>
  )
}

export function Hero() {
  /* Массив обязан быть стабильным: FrameScrub перезагружает кадры,
     когда меняется ссылка на него. */
  const frames = useMemo(
    () =>
      Array.from({ length: FRAME_COUNT }, (_, i) =>
        asset(`peony-${String(i).padStart(2, "0")}.webp`),
      ),
    [],
  )

  return (
    <FrameScrub id="hero" frames={frames} alt="Раскрывающийся бутон пиона крупным планом">
      {({ progress, reduced }) => <HeroOverlay progress={progress} reduced={reduced} />}
    </FrameScrub>
  )
}

export default Hero
