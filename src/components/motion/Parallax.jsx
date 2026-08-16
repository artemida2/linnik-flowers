import { useRef } from "react"
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * Мягкий параллакс по скроллу. Держите speed в пределах 0.1–0.25:
 * на большем элемент уезжает от своего блока и ломает композицию.
 *
 *   <Parallax speed={0.15}><img … /></Parallax>
 */
export function Parallax({ children, className, speed = 0.15, ...props }) {
  const shouldReduce = useReducedMotion()
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 100}%`, `${-speed * 100}%`])

  if (shouldReduce) {
    return (
      <div className={cn(className)} {...props}>
        {children}
      </div>
    )
  }

  return (
    <motion.div ref={ref} style={{ y }} className={cn(className)} {...props}>
      {children}
    </motion.div>
  )
}
