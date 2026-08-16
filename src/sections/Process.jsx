import { useRef } from "react"
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "motion/react"
import { Section } from "@/components/layout/Section"
import { Reveal } from "@/components/motion/Reveal"
import { Stagger, StaggerItem } from "@/components/motion/Stagger"
import { process } from "@/data"

/**
 * КАК СОБИРАЕТСЯ БУКЕТ — четыре шага вдоль растущего стебля.
 *
 * Линия слева дорисовывается по мере прокрутки секции. Это единственное
 * непрерывное движение на странице после героя, и оно здесь не ради приёма:
 * секция отвечает на вопрос «что будет происходить дальше», а растущая линия
 * показывает, что процесс идёт по порядку и заканчивается.
 */
export function Process() {
  const reduced = useReducedMotion()
  const ref = useRef(null)

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 75%", "end 85%"],
  })
  const grow = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  const scaleY = useTransform(grow, [0, 1], [0, 1])

  return (
    <Section id="process" className="bg-background">
      <Reveal>
        <h2 className="max-w-2xl text-headline font-display">{process.title}</h2>
        <p className="mt-4 max-w-xl text-muted-foreground">{process.lead}</p>
      </Reveal>

      <div ref={ref} className="relative mt-14 pl-8 sm:pl-12">
        {/* Стебель: бледная направляющая во всю высоту и живая линия поверх. */}
        <span
          aria-hidden="true"
          className="absolute top-2 bottom-2 left-0 w-px bg-border sm:left-1"
        />
        <motion.span
          aria-hidden="true"
          style={reduced ? undefined : { scaleY }}
          className="absolute top-2 bottom-2 left-0 w-px origin-top bg-primary sm:left-1"
        />

        <Stagger className="grid gap-12 sm:gap-14">
          {process.steps.map((step) => (
            <StaggerItem key={step.n} className="relative">
              <span
                aria-hidden="true"
                className="absolute top-2.5 -left-8 size-1.5 rounded-full bg-primary sm:-left-11"
              />
              <p className="text-2xs font-medium tracking-[0.2em] text-muted-foreground tabular-nums">
                {step.n}
              </p>
              <h3 className="mt-2 font-display text-2xl">{step.title}</h3>
              <p className="mt-3 max-w-xl text-muted-foreground">{step.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </Section>
  )
}

export default Process
