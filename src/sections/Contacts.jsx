import { Button } from "@/components/ui/button"
import { Section } from "@/components/layout/Section"
import { Reveal } from "@/components/motion/Reveal"
import { Magnetic } from "@/components/motion/Magnetic"
import { business, contacts, hero, legal } from "@/data"

/**
 * КОНТАКТЫ И ПОДВАЛ.
 *
 * Каналы связи рисуются только те, что заведены в business.json: пустое поле
 * означает «канала нет», и кнопка не появляется. Так клон не уезжает
 * с мёртвой ссылкой на несуществующий телеграм.
 */
export function Contacts() {
  const channels = [
    contacts.whatsapp ? { label: "WhatsApp", href: contacts.whatsapp } : null,
    contacts.telegram ? { label: "Telegram", href: contacts.telegram } : null,
    contacts.vk ? { label: "ВКонтакте", href: contacts.vk } : null,
    contacts.emailHref ? { label: "Почта", href: contacts.emailHref } : null,
  ].filter(Boolean)

  return (
    <Section id="contacts" className="bg-leaf text-leaf-foreground">
      <div className="grid gap-14 md:grid-cols-[1.2fr_1fr] md:gap-16">
        <Reveal>
          <h2 className="max-w-lg text-headline font-display">
            Напишите повод и бюджет — остальное предложим сами
          </h2>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic>
              <Button size="lg" asChild>
                <a href={contacts.primary}>{hero.primaryCta.label}</a>
              </Button>
            </Magnetic>
            <Button
              size="lg"
              variant="outline"
              className="border-leaf-foreground/30 text-leaf-foreground hover:bg-leaf-foreground/10 hover:text-leaf-foreground"
              asChild
            >
              <a href={contacts.phoneHref}>{contacts.phone}</a>
            </Button>
          </div>

          {channels.length ? (
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {channels.map((channel) => (
                <li key={channel.label}>
                  <a
                    href={channel.href}
                    className="text-leaf-foreground/75 underline-offset-4 hover:text-leaf-foreground hover:underline"
                  >
                    {channel.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </Reveal>

        <Reveal delay={0.1} as="dl" className="grid gap-6 text-sm">
          <div>
            <dt className="text-leaf-foreground/60">Адрес</dt>
            <dd className="mt-1">
              {contacts.mapLink ? (
                <a
                  href={contacts.mapLink}
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {contacts.addressFull}
                </a>
              ) : (
                contacts.addressFull
              )}
              {contacts.addressNote ? (
                <span className="mt-1 block text-leaf-foreground/60">{contacts.addressNote}</span>
              ) : null}
            </dd>
          </div>

          {/* Часы и реквизиты есть не у каждого клиента. Пустой блок с одним
              заголовком выглядит как недоделанный сайт, поэтому его просто
              нет — вместо «Реквизиты: —». */}
          {contacts.hours ? (
            <div>
              <dt className="text-leaf-foreground/60">Часы работы</dt>
              <dd className="mt-1">{contacts.hours}</dd>
            </div>
          ) : null}

          {legal.legalName || legal.ogrn || legal.inn ? (
            <div>
              <dt className="text-leaf-foreground/60">Реквизиты</dt>
              <dd className="mt-1 text-leaf-foreground/75">
                {legal.legalName}
                {legal.ogrn ? <span className="block">ОГРНИП {legal.ogrn}</span> : null}
                {legal.inn ? <span className="block">ИНН {legal.inn}</span> : null}
              </dd>
            </div>
          ) : null}
        </Reveal>
      </div>

      <p className="mt-16 border-t border-leaf-foreground/15 pt-6 text-2xs text-leaf-foreground/50">
        © {new Date().getFullYear()} {business.shortName || business.name}. Состав букетов зависит от поставки —
        фотографию готового букета присылаем до отправки.
      </p>
    </Section>
  )
}

export default Contacts
