import { useRef } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { DURATION, EASE, VIEWPORT } from "@/lib/motion"

/**
 * Раскрытие шторкой: содержимое проявляется, будто из-под него уводят полосу.
 *
 *   <Unmask from="bottom"><img … /></Unmask>
 *
 * Почему clip-path, а не opacity: у фотографии выцветание из прозрачности
 * читается как медленная загрузка, а движение края — как намеренный жест.
 * Картинка при этом всё время присутствует целиком, поэтому LCP не страдает:
 * браузер начинает её грузить сразу, а не после старта анимации.
 *
 * Внутри лежит лёгкий контр-зум: без него край шторки скользит по неподвижному
 * кадру и эффект выглядит как простое обрезание.
 *
 * ВАЖНО про устройство: наблюдаем за внешней обёрткой, а clip-path вешаем
 * на внутреннюю. Если следить за тем же узлом, который обрезаем, получается
 * тупик: inset(100%) схлопывает площадь элемента в ноль, IntersectionObserver
 * считает его невидимым, шторка не открывается — и открыться уже не может.
 * Ошибки при этом нет ни одной, кадр просто молча остаётся пустым.
 */

/** Все значения в процентах: смешивать «100%» с голыми нулями в clip-path нельзя. */
const SIDES = {
  bottom: "inset(100% 0% 0% 0%)",
  top: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
}

const SHOWN = "inset(0% 0% 0% 0%)"

export function Unmask({ children, className, from = "bottom", delay = 0, ...props }) {
  const shouldReduce = useReducedMotion()
  const ref = useRef(null)
  const inView = useInView(ref, { once: VIEWPORT.once, amount: VIEWPORT.amount })

  if (shouldReduce) {
    return (
      <div className={cn("overflow-hidden", className)} {...props}>
        {children}
      </div>
    )
  }

  const hidden = SIDES[from] ?? SIDES.bottom

  return (
    <div ref={ref} className={cn(className)} {...props}>
      <motion.div
        className="overflow-hidden"
        initial={{ clipPath: hidden }}
        animate={{ clipPath: inView ? SHOWN : hidden }}
        transition={{
          // Заметно медленнее обычного reveal: шторка на большом кадре —
          // единственный момент, где 400 мс читаются как рывок.
          duration: DURATION.base * 1.6,
          ease: EASE.out,
          delay,
        }}
      >
        <motion.div
          initial={{ scale: 1.06 }}
          animate={{ scale: inView ? 1 : 1.06 }}
          transition={{ duration: DURATION.base * 2, ease: EASE.out, delay }}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  )
}
