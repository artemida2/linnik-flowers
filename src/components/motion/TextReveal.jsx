import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { DURATION, EASE, VIEWPORT } from "@/lib/motion"

/**
 * Заголовок, который собирается по словам. Уместен ОДИН раз на страницу —
 * обычно в герое. Во втором и третьем месте выглядит как приём ради приёма.
 *
 * Важно: слова остаются словами в DOM (span внутри одного элемента), поэтому
 * скринридер и выделение текста работают нормально. По буквам не разбиваем
 * специально — это ломает чтение вслух.
 */
export function TextReveal({ text, className, as: Tag = "h1", step = 0.045, ...props }) {
  const shouldReduce = useReducedMotion()
  const words = String(text).split(" ")

  if (shouldReduce) {
    return (
      <Tag className={cn(className)} {...props}>
        {text}
      </Tag>
    )
  }

  return (
    <Tag className={cn(className)} {...props}>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden="true"
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT}
        variants={{ visible: { transition: { staggerChildren: step } } }}
        className="inline"
      >
        {words.map((word, i) => (
          <span key={`${word}-${i}`} className="inline-block overflow-hidden align-bottom">
            <motion.span
              className="inline-block"
              variants={{
                hidden: { y: "110%", opacity: 0 },
                visible: {
                  y: "0%",
                  opacity: 1,
                  transition: { duration: DURATION.base, ease: EASE.out },
                },
              }}
            >
              {word}
              {i < words.length - 1 ? " " : ""}
            </motion.span>
          </span>
        ))}
      </motion.span>
    </Tag>
  )
}
