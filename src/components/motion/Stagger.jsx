import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { fadeUp, staggerParent, useMotionPreset } from "@/lib/motion"

/**
 * Последовательное появление списка: карточки услуг, отзывы, пункты меню.
 *
 *   <Stagger className="grid gap-6 md:grid-cols-3">
 *     {items.map((item) => (
 *       <StaggerItem key={item.id}>…</StaggerItem>
 *     ))}
 *   </Stagger>
 *
 * step держите в районе 0.05–0.09: при 0.15 и восьми карточках последняя
 * приедет через секунду с лишним, и это уже читается как тормоза.
 */
export function Stagger({ children, className, step = 0.07, delayChildren = 0, ...props }) {
  const preset = useMotionPreset(staggerParent(step, delayChildren))

  return (
    <motion.div {...preset} className={cn(className)} {...props}>
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className, variants = fadeUp, ...props }) {
  return (
    <motion.div variants={variants} className={cn(className)} {...props}>
      {children}
    </motion.div>
  )
}
