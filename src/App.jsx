import { ScrollProgress } from "@/components/motion/ScrollProgress"
import { Header } from "@/sections/Header"
import { Hero } from "@/sections/Hero"
import { Manifest } from "@/sections/Manifest"
import { Catalog } from "@/sections/Catalog"
import { Occasions } from "@/sections/Occasions"
import { Process } from "@/sections/Process"
import { Delivery } from "@/sections/Delivery"
import { Faq } from "@/sections/Faq"
import { Contacts } from "@/sections/Contacts"

/**
 * Порядок секций объяснён в PRODUCT.md и менять его без причины не стоит:
 * он повторяет порядок, в котором у человека возникают вопросы.
 *
 * Ни одной строки текста и ни одного контакта в этом файле нет и быть
 * не должно — всё приходит из src/data.
 */
export default function App() {
  return (
    <>
      <ScrollProgress />
      <Header />

      <main id="top">
        <Hero />
        <Manifest />
        <Catalog />
        <Occasions />
        <Process />
        <Delivery />
        <Faq />
        <Contacts />
      </main>
    </>
  )
}
