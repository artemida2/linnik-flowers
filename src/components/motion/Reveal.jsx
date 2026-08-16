import { useMemo } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { fadeUp, useMotionPreset } from "@/lib/motion"

/**
 * Ключевая анимация секции: элемент появляется один раз при попадании
 * в область просмотра. Ровно один Reveal на экран — если их три подряд,
 * страница начинает «дёргаться» при скролле.
 *
 *   <Reveal><h2>Заголовок</h2></Reveal>
 *   <Reveal variants={scaleIn} delay={0.1}>…</Reveal>
 *   <Reveal as="li">…</Reveal>
 */
export function Reveal({
  children,
  className,
  variants = fadeUp,
  delay = 0,
  as = "div",
  ...props
}) {
  const preset = useMotionPreset(variants, { delay })

  // motion.create() на каждый рендер вернул бы новый тип компонента,
  // а React на смену типа отвечает размонтированием поддерева —
  // анимация проигрывалась бы заново при любом обновлении состояния.
  const Component = useMemo(() => motion.create(as), [as])

  return (
    <Component {...preset} className={cn(className)} {...props}>
      {children}
    </Component>
  )
}
