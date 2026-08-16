import { useId, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Plus } from "lucide-react"
import { Section } from "@/components/layout/Section"
import { Reveal } from "@/components/motion/Reveal"
import { DURATION, EASE } from "@/lib/motion"
import { faq } from "@/data"

/**
 * ВОПРОСЫ. Открыт всегда ровно один — иначе секция превращается в простыню
 * и перестаёт быть списком вопросов.
 *
 * Кнопка внутри заголовка, а не наоборот: так скринридер объявляет вопрос
 * как интерактивный элемент и сообщает состояние через aria-expanded.
 */
export function Faq() {
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(0)
  const baseId = useId()

  return (
    <Section id="faq" className="bg-background">
      <div className="grid gap-12 md:grid-cols-[1fr_1.4fr] md:gap-16">
        <Reveal>
          <h2 className="text-headline font-display">Вопросы, которые задают</h2>
        </Reveal>

        <ul className="border-t border-border">
          {faq.map((item, i) => {
            const expanded = open === i
            const panelId = `${baseId}-panel-${i}`
            const buttonId = `${baseId}-button-${i}`

            return (
              <li key={item.q} className="border-b border-border">
                <h3>
                  <button
                    type="button"
                    id={buttonId}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? -1 : i)}
                    className="flex w-full items-start justify-between gap-6 py-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                  >
                    <span className="font-display text-lg">{item.q}</span>
                    <motion.span
                      animate={reduced ? undefined : { rotate: expanded ? 45 : 0 }}
                      transition={{ duration: DURATION.micro, ease: EASE.out }}
                      className="mt-1 shrink-0 text-primary"
                      aria-hidden="true"
                    >
                      <Plus className="size-4" />
                    </motion.span>
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={reduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduced ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: DURATION.fast, ease: EASE.inOut }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-6 text-muted-foreground">{item.a}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}

export default Faq
