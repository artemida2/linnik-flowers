import { useEffect, useRef, useState } from "react"
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * ============================================================================
 * ЗАКРЕПЛЁННАЯ ГОРИЗОНТАЛЬНАЯ ЛЕНТА
 * ============================================================================
 *
 * Секция закрепляется на экране, вертикальная прокрутка едет по ленте вбок.
 *
 * Основа — Horizontal Scroll Gallery с 21st.dev (pulkitxm): та же схема
 * «высокая обёртка + sticky + перевод прогресса в translateX». Переписано:
 *
 *   • сдвиг считается через useScroll/useTransform и подпружинен — сырой
 *     translateX по событию скролла на трекпаде идёт ступеньками;
 *   • высота обёртки не задаётся на глаз в процентах, а выводится из реальной
 *     ширины ленты: сколько пикселей едем вбок, столько и прокручиваем вниз.
 *     Иначе лента либо не доезжает до конца, либо стоит на месте в конце —
 *     и то и другое ловится только на чужом экране;
 *   • при prefers-reduced-motion закрепление снимается совсем: остаётся
 *     обычная лента с горизонтальной прокруткой пальцем.
 */
export function HorizontalRail({ children, className, trackClassName, label }) {
  const reduced = useReducedMotion()
  const wrapperRef = useRef(null)
  const trackRef = useRef(null)
  const [distance, setDistance] = useState(0)

  /* Сколько ленте ехать вбок. Пересчитывается на резайз и на смену
     содержимого: ширина карточек зависит от шрифта, а он приезжает позже. */
  useEffect(() => {
    const track = trackRef.current
    if (!track || reduced) return

    const measure = () => {
      /* Ширину экрана берём с обёртки, а не с самой ленты: лента растянута
         по содержимому (w-max), её clientWidth равен scrollWidth, и разница
         всегда выходила бы нулём. */
      const viewport = wrapperRef.current?.clientWidth ?? window.innerWidth
      setDistance(Math.max(0, track.scrollWidth - viewport))
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(track)
    if (wrapperRef.current) ro.observe(wrapperRef.current)
    for (const child of track.children) ro.observe(child)

    return () => ro.disconnect()
  }, [reduced, children])

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end end"],
  })

  const x = useTransform(scrollYProgress, [0, 1], [0, -distance])
  const smoothX = useSpring(x, { stiffness: 220, damping: 40, restDelta: 0.5 })

  if (reduced) {
    return (
      <div
        className={cn("overflow-x-auto", className)}
        role="group"
        aria-label={label}
        tabIndex={0}
      >
        <div className={cn("flex w-max", trackClassName)}>{children}</div>
      </div>
    )
  }

  return (
    <div
      ref={wrapperRef}
      className={cn("relative w-full", className)}
      /* Экран на закрепление + столько, сколько реально ехать вбок. */
      style={{ height: `calc(100vh + ${distance}px)` }}
    >
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <motion.div
          ref={trackRef}
          style={{ x: smoothX }}
          className={cn("flex w-max will-change-transform", trackClassName)}
          role="group"
          aria-label={label}
        >
          {children}
        </motion.div>
      </div>
    </div>
  )
}

export default HorizontalRail
