import { useState } from "react"
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react"
import { Button } from "@/components/ui/button"
import { DURATION, EASE } from "@/lib/motion"
import { business, contacts, hero, nav } from "@/data"

/**
 * ШАПКА появляется только после героя.
 *
 * В герое она была бы лишней: там весь экран — одно изображение и одно
 * действие, и панель поверх него ломает кадр. Дальше по странице шапка
 * нужна — без неё с середины лендинга некуда деться, кроме как скроллить
 * обратно вверх.
 */
export function Header() {
  const [shown, setShown] = useState(false)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, "change", (value) => {
    /* Порог — конец закреплённого героя, а не «один экран». Герой держится
       на экране несколько экранов прокрутки, и шапка, выехавшая по высоте
       вьюпорта, легла бы поверх ещё живого кадра. Если героя на странице
       нет (клон его убрал), откатываемся на высоту экрана. */
    const hero = document.getElementById("hero")
    const threshold = hero ? hero.offsetHeight - window.innerHeight * 0.15 : window.innerHeight
    setShown(value > threshold)
  })

  return (
    <AnimatePresence>
      {shown ? (
        <motion.header
          initial={{ y: "-100%" }}
          animate={{ y: "0%" }}
          exit={{ y: "-100%" }}
          transition={{ duration: DURATION.fast, ease: EASE.out }}
          className="fixed inset-x-0 top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md"
        >
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
            <a href="#top" className="font-display text-lg">
              {business.shortName || business.name}
            </a>

            <nav aria-label="Разделы страницы" className="hidden lg:block">
              <ul className="flex items-center gap-7 text-sm">
                {nav.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex items-center gap-3">
              <a
                href={contacts.phoneHref}
                className="hidden text-sm tabular-nums underline-offset-4 hover:underline sm:block"
              >
                {contacts.phone}
              </a>
              <Button size="sm" asChild>
                <a href={contacts.primary}>{hero.primaryCta.label}</a>
              </Button>
            </div>
          </div>
        </motion.header>
      ) : null}
    </AnimatePresence>
  )
}

export default Header
