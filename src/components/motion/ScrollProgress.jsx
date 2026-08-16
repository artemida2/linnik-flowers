import { motion, useScroll, useSpring, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * Полоса прогресса чтения вверху страницы. Дешёвый и уместный приём
 * для длинного лендинга — но только если страница действительно длинная.
 */
export function ScrollProgress({ className }) {
  const shouldReduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.001 })

  if (shouldReduce) return null

  return (
    <motion.div
      style={{ scaleX }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary",
        className,
      )}
      aria-hidden="true"
    />
  )
}
