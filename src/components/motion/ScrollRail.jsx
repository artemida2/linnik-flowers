import { useEffect, useRef, useState } from "react"
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { useMediaQuery } from "@/hooks/useMediaQuery"

/**
 * Горизонтальный рельс, который едет от вертикального скролла.
 *
 *   <ScrollRail>
 *     <RailCard>…</RailCard>
 *     <RailCard>…</RailCard>
 *   </ScrollRail>
 *
 * Секция прилипает к верху экрана, и пока страница прокручивается вниз,
 * карточки уезжают влево. Заимствовано из «Process Timeline» на 21st.dev
 * и переписано под правила проекта. Что изменено и почему:
 *
 *  • ширина считалась через window.innerWidth прямо в теле рендера — это
 *    не обновлялось при изменении размера окна и падало бы на сервере;
 *    здесь ResizeObserver и настоящая ширина трека;
 *  • зависимость @uidotdev/usehooks убрана, наблюдатель занимает пять строк;
 *  • индигово-фиолетовый градиент оригинала заменён на токены проекта;
 *  • на узком экране горизонтальный рельс — это отъём управления скроллом
 *    у пользователя, поэтому там обычный вертикальный список;
 *  • при prefers-reduced-motion тоже список: прилипание с уездом вбок —
 *    ровно то движение, от которого укачивает.
 */
export function ScrollRail({ children, className, gap = "2rem" }) {
  const shouldReduce = useReducedMotion()
  const isWide = useMediaQuery("(min-width: 64rem)")

  /**
   * Рельс вынесен в отдельный компонент намеренно. useScroll привязывается
   * к элементу при монтировании и на смену содержимого ref потом не
   * реагирует. Если бы рельс и запасной список жили в одном компоненте,
   * useScroll успел бы примонтироваться в тот момент, когда показан список,
   * а элемента рельса ещё нет, — и дальше прогресс навсегда остался бы нулём.
   */
  if (!isWide || shouldReduce) {
    return (
      <div className={cn("grid", className)} style={{ gap }}>
        {children}
      </div>
    )
  }

  return (
    <Rail className={className} gap={gap}>
      {children}
    </Rail>
  )
}

function Rail({ children, className, gap }) {
  const wrapRef = useRef(null)
  const trackRef = useRef(null)

  /**
   * Дистанция проезда хранится и в состоянии, и в ref, и это не дублирование.
   * Состояние нужно, чтобы пересчиталась высота обёртки. Ref нужен функции
   * преобразования: диапазон, переданный в useTransform массивом, фиксируется
   * на первом рендере, когда дистанция ещё нулевая, и рельс потом стоит
   * на месте при уже правильной высоте.
   */
  const [distance, setDistance] = useState(0)
  const distanceRef = useRef(0)

  useEffect(() => {
    const track = trackRef.current
    const wrap = wrapRef.current
    if (!track || !wrap) return

    const measure = () => {
      const next = Math.max(0, track.scrollWidth - wrap.clientWidth)
      distanceRef.current = next
      setDistance(next)
    }
    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(track)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [children])

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  })

  /**
   * Сдвиг привязан к прокрутке напрямую, без сглаживающей пружины. Пружина
   * здесь даёт отставание от пальца: рельс продолжает ехать, когда скролл уже
   * остановлен, и это читается как залипание, а не как плавность.
   */
  const x = useTransform(scrollYProgress, (value) => -value * distanceRef.current)

  // Высота обёртки — экран плюс дистанция: только тогда рельс доезжает ровно
  // к моменту, когда секция уходит вверх.
  return (
    <div ref={wrapRef} style={{ height: `calc(100vh + ${distance}px)` }} className={className}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <motion.div
          ref={trackRef}
          style={{ x, gap }}
          className="flex flex-nowrap will-change-transform"
        >
          {children}
        </motion.div>
      </div>
    </div>
  )
}

/** Карточка рельса. Ширина фиксированная — иначе трек нечего измерять. */
export function RailCard({ children, className }) {
  return (
    <article
      className={cn(
        "flex min-w-[min(32rem,72vw)] max-w-[min(32rem,72vw)] flex-col",
        "rounded-card border border-border bg-card p-8",
        className,
      )}
    >
      {children}
    </article>
  )
}
