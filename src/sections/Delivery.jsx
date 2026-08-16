import { Section } from "@/components/layout/Section"
import { Reveal } from "@/components/motion/Reveal"
import { Stagger, StaggerItem } from "@/components/motion/Stagger"
import { delivery } from "@/data"

/**
 * ДОСТАВКА — самый частый повод не оформить заказ. Поэтому цифры стоят
 * до кнопки, а не после неё, и оговорка про «после 12:00» дана прямо,
 * а не спрятана в сноску.
 */
export function Delivery() {
  return (
    <Section id="delivery" className="bg-leaf text-leaf-foreground">
      <div className="grid gap-12 md:grid-cols-[1fr_1.2fr] md:gap-16">
        <Reveal>
          <h2 className="text-headline font-display">{delivery.title}</h2>
          <p className="mt-4 max-w-sm text-leaf-foreground/75">{delivery.lead}</p>
        </Reveal>

        <div>
          <Stagger className="grid gap-px bg-leaf-foreground/15">
            {delivery.items.map((item, i) => (
              <StaggerItem
                key={`${item.name}-${i}`}
                className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 bg-leaf py-5"
              >
                <span className="font-medium">{item.name}</span>
                <span className="text-right tabular-nums">{item.price}</span>
                <span className="col-span-2 text-sm text-leaf-foreground/65">{item.note}</span>
              </StaggerItem>
            ))}
          </Stagger>

          <Reveal delay={0.1}>
            <p className="mt-8 border-l-2 border-bloom pl-5 text-sm text-leaf-foreground/75">
              {delivery.note}
            </p>
          </Reveal>
        </div>
      </div>
    </Section>
  )
}

export default Delivery
