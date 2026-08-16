import { Section } from "@/components/layout/Section"
import { Reveal } from "@/components/motion/Reveal"
import { Stagger, StaggerItem } from "@/components/motion/Stagger"
import { TextReveal } from "@/components/motion/TextReveal"
import { about, hero } from "@/data"

/**
 * Первый экран после героя. Здесь человек приземляется с настроения
 * на конкретику, поэтому цифры идут раньше слов.
 */
export function Manifest() {
  return (
    <>
      {/* Факты вплотную к герою и без отступа сверху: полоса читается как
          подпись под кадром, а не как отдельная секция. */}
      <Section size="tight" className="bg-paper">
        <dl className="grid gap-8 sm:grid-cols-3">
          {hero.facts.map((fact) => (
            <div key={fact.label} className="border-t border-border pt-4">
              <dt className="sr-only">{fact.label}</dt>
              <dd>
                <span className="block font-display text-3xl">{fact.value}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{fact.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="about" className="bg-paper">
        <div className="grid gap-12 md:grid-cols-[1.1fr_1fr] md:gap-16">
          <div>
            <TextReveal as="h2" text={about.title} className="text-headline font-display" />
            <Reveal delay={0.12}>
              <p className="mt-6 max-w-md text-lg text-muted-foreground">{about.lead}</p>
            </Reveal>
          </div>

          <Stagger className="grid gap-8">
            {about.points.map((point) => (
              <StaggerItem key={point.title}>
                <h3 className="font-display text-xl">{point.title}</h3>
                <p className="mt-2 text-muted-foreground">{point.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </Section>
    </>
  )
}

export default Manifest
