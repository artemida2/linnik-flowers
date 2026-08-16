import { motion } from "motion/react"
import { Section } from "@/components/layout/Section"
import { Reveal } from "@/components/motion/Reveal"
import { Stagger, StaggerItem } from "@/components/motion/Stagger"
import { hoverLift, useInteraction } from "@/lib/motion"
import { occasions } from "@/data"

/**
 * ПОВОДЫ — вход для человека, который знает ситуацию, но не знает состав.
 * Каталог отвечает на «сколько стоит», эта секция — на «а что в моём случае».
 */
export function Occasions() {
  const lift = useInteraction(hoverLift)

  return (
    <Section id="occasions" className="bg-paper">
      <Reveal>
        <h2 className="max-w-2xl text-headline font-display">С каким поводом приходят</h2>
      </Reveal>

      <Stagger className="mt-12 grid gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {occasions.map((item) => (
          <StaggerItem key={item.id}>
            {/* Сетка из линий вместо отдельных карточек: у карточек с тенями
                на тёплом фоне грязные края, а нам нужна витринная таблица. */}
            <motion.div {...lift} className="h-full bg-background p-7">
              <h3 className="font-display text-xl">{item.name}</h3>
              <span aria-hidden="true" className="mt-3 block h-px w-8 bg-bloom" />
              <p className="mt-4 text-sm text-muted-foreground">{item.text}</p>
            </motion.div>
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  )
}

export default Occasions
