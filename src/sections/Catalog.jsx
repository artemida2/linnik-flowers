import { Button } from "@/components/ui/button"
import { HorizontalRail } from "@/components/motion/HorizontalRail"
import { Reveal } from "@/components/motion/Reveal"
import { contacts, hero, services } from "@/data"

/**
 * КАТАЛОГ — закреплённая лента: прокрутка вниз ведёт витрину вбок.
 *
 * Карточки намеренно текстовые. Фотография букета в этой нише устаревает
 * за неделю (состав сезонный), и красивый снимок того, чего сегодня нет, —
 * прямой путь к разговору «а на картинке было по-другому». Клон под
 * конкретный магазин подставляет свои фото, если они у него есть и если
 * их кто-то будет обновлять.
 */
export function Catalog() {
  return (
    <section id="catalog" className="bg-background">
      <div className="mx-auto w-full max-w-6xl px-5 pt-20 sm:px-8 md:pt-28">
        <Reveal>
          <h2 className="max-w-2xl text-headline font-display">Что можно заказать</h2>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Цены указаны за букет целиком. Доставка считается отдельно и известна до оплаты.
          </p>
        </Reveal>
      </div>

      <HorizontalRail
        label="Витрина букетов"
        trackClassName="gap-5 px-5 sm:gap-6 sm:px-8"
      >
        {services.map((group) => (
          <article
            key={group.id}
            className="flex w-[82vw] shrink-0 flex-col rounded-card border border-border bg-paper p-7 sm:w-[26rem] sm:p-9"
          >
            <h3 className="font-display text-2xl">{group.name}</h3>
            {group.summary ? (
              <p className="mt-3 text-sm text-muted-foreground">{group.summary}</p>
            ) : null}

            {/* Ключ по индексу, а не по названию: в живых прайсах позиции
                повторяются («Сумка с цветами» за 2500 и за 3200 — это две
                разные витрины), и по названию React ронял бы дубликаты.
                Список к тому же прокручивается: карточка ленты не должна
                перерастать экран, если у магазина в группе больше позиций,
                чем помещается. */}
            <ul className="mt-7 max-h-[52vh] space-y-4 overflow-y-auto border-t border-border pt-6">
              {group.items.map((item, i) => (
                <li key={`${item.name}-${i}`} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-right tabular-nums">{item.price}</span>
                  {item.note ? (
                    <span className="col-span-2 text-sm text-muted-foreground">{item.note}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </article>
        ))}

        {/* Последняя панель — не карточка товара, а выход из витрины.
            Без неё лента заканчивается прайсом и человек уезжает дальше
            листать, так и не написав. */}
        <article className="flex w-[82vw] shrink-0 flex-col justify-between rounded-card bg-leaf p-7 text-leaf-foreground sm:w-[26rem] sm:p-9">
          <div>
            <h3 className="font-display text-2xl">Не нашли нужного?</h3>
            <p className="mt-3 text-leaf-foreground/80">
              Напишите повод и бюджет — предложим состав из того, что пришло на этой неделе,
              и назовём итоговую цену до сборки.
            </p>
          </div>
          <Button size="lg" className="mt-8 self-start" asChild>
            <a href={contacts.primary}>{hero.primaryCta.label}</a>
          </Button>
        </article>
      </HorizontalRail>
    </section>
  )
}

export default Catalog
