import { cn } from "@/lib/utils"

/**
 * Единый вертикальный ритм и ширина контента для всех секций лендинга.
 * Если каждая секция задаёт свои py-* и max-w-*, страница разъезжается —
 * это одна из вещей, которые Impeccable отмечает как несогласованность.
 */
export function Section({ children, className, id, size = "default", ...props }) {
  const padding = {
    default: "py-20 md:py-28",
    tight: "py-12 md:py-16",
    hero: "pt-28 pb-20 md:pt-36 md:pb-28",
  }[size]

  return (
    <section id={id} className={cn("relative", padding, className)} {...props}>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  )
}
