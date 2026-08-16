import { useRef } from "react"
import { motion, useMotionValue, useSpring, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * Магнитная кнопка: элемент слегка тянется к курсору. Хорошо работает
 * на главном CTA — ровно на одном.
 *
 * Эффект строго мышиный: на тач-устройствах указателя нет, поэтому
 * обработчики вешаются только при наличии hover-указателя.
 */
export function Magnetic({ children, className, strength = 0.28, radius = 120, ...props }) {
  const shouldReduce = useReducedMotion()
  const ref = useRef(null)

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, { stiffness: 260, damping: 22, mass: 0.5 })
  const springY = useSpring(y, { stiffness: 260, damping: 22, mass: 0.5 })

  function handleMove(event) {
    const node = ref.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    if (Math.hypot(dx, dy) > radius) return
    x.set(dx * strength)
    y.set(dy * strength)
  }

  function handleLeave() {
    x.set(0)
    y.set(0)
  }

  if (shouldReduce) {
    return (
      <div className={cn(className)} {...props}>
        {children}
      </div>
    )
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => e.pointerType === "mouse" && handleMove(e)}
      onPointerLeave={handleLeave}
      style={{ x: springX, y: springY }}
      className={cn("inline-block", className)}
      {...props}
    >
      {children}
    </motion.div>
  )
}
