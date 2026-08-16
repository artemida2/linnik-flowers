/**
 * ============================================================================
 * ХОРЕОГРАФИЯ ПРОЕКТА — единый источник правды по анимациям
 * ============================================================================
 *
 * Правила, под которые заточен этот файл:
 *   • одна ключевая анимация на экран при скролле, остальное — микроинтеракции;
 *   • ничего не двигается дольше 400 мс;
 *   • ничего не мигает и не трясётся в бесконечном цикле;
 *   • prefers-reduced-motion уважается ВСЕГДА (см. useMotionPreset ниже).
 *
 * Не пишите duration/ease числами прямо в компонентах — берите отсюда.
 * Иначе через три секции хореография расползётся и лендинг будет выглядеть
 * как склейка из разных шаблонов (типовой признак ИИ-вёрстки).
 */

import { useReducedMotion } from "motion/react"

/* --- Тайминги ------------------------------------------------------------ */

export const DURATION = {
  /** hover, tap, смена иконки */
  micro: 0.18,
  /** появление элемента, смена состояния кнопки */
  fast: 0.28,
  /** reveal секции при скролле — верхняя граница «незаметности» */
  base: 0.4,
}

/* --- Кривые (совпадают с --ease-* токенами в index.css) ------------------ */

export const EASE = {
  /** основной выход: быстро стартует, мягко тормозит */
  out: [0.16, 1, 0.3, 1],
  /** симметричная, для layout-переходов и модалок */
  inOut: [0.65, 0, 0.35, 1],
}

/* --- Настройки viewport для whileInView --------------------------------- */

/**
 * once: true — анимация проигрывается один раз. Повторный reveal при каждом
 * проходе мимо секции раздражает и читается как баг.
 * amount: 0.25 — старт, когда видна четверть блока, а не когда он «чиркнул» край.
 */
export const VIEWPORT = { once: true, amount: 0.25, margin: "0px 0px -10% 0px" }

/* --- Variants ------------------------------------------------------------ */

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE.out },
  },
}

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: DURATION.base, ease: EASE.out } },
}

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: DURATION.base, ease: EASE.out },
  },
}

/**
 * Сдвиг сбоку. ВНИМАНИЕ: на мобильных легко ловит горизонтальный скролл —
 * секция-родитель должна иметь overflow-x: clip (уже стоит на body).
 */
export const slideIn = (from = "left", distance = 40) => ({
  hidden: { opacity: 0, x: from === "left" ? -distance : distance },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATION.base, ease: EASE.out },
  },
})

/** Родитель для последовательного появления детей. */
export const staggerParent = (stagger = 0.07, delayChildren = 0) => ({
  hidden: {},
  visible: {
    transition: { staggerChildren: stagger, delayChildren },
  },
})

/** Пружина для layout-анимаций (карточки, модалки, переключатели табов). */
export const layoutSpring = { type: "spring", stiffness: 380, damping: 34, mass: 0.9 }

/* --- Микроинтеракции ----------------------------------------------------- */

export const hoverLift = {
  whileHover: { y: -3, transition: { duration: DURATION.micro, ease: EASE.out } },
  whileTap: { scale: 0.98, transition: { duration: DURATION.micro } },
}

/* --- Reduced motion ------------------------------------------------------ */

const STATIC_VARIANTS = {
  hidden: { opacity: 1, x: 0, y: 0, scale: 1 },
  visible: { opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: 0 } },
}

/**
 * Задержка вживляется внутрь variants, а не в проп `transition`.
 * Проп `transition` на компоненте перебивает transition варианта целиком —
 * и вместе с задержкой уехали бы duration и ease. Тихая, но заметная поломка.
 */
function withDelay(variants, delay) {
  if (!delay || typeof variants?.visible !== "object") return variants
  return {
    ...variants,
    visible: {
      ...variants.visible,
      transition: { ...(variants.visible.transition ?? {}), delay },
    },
  }
}

/**
 * Единственный правильный способ применять variants в этом проекте.
 *
 *   const motionProps = useMotionPreset(fadeUp)
 *   <motion.div {...motionProps}>…</motion.div>
 *
 *   const motionProps = useMotionPreset(scaleIn, { delay: 0.15 })
 *
 * При включённом «уменьшить движение» вернёт вариант без анимации, но
 * с конечным (видимым) состоянием — контент не должен пропадать.
 */
export function useMotionPreset(variants = fadeUp, options = {}) {
  const shouldReduce = useReducedMotion()
  const {
    viewport = VIEWPORT,
    initial = "hidden",
    whileInView = "visible",
    delay = 0,
  } = options

  if (shouldReduce) {
    return { variants: STATIC_VARIANTS, initial: "visible", animate: "visible" }
  }

  return { variants: withDelay(variants, delay), initial, whileInView, viewport }
}

/**
 * То же для микроинтеракций: при reduced motion возвращает пустой объект,
 * то есть hover/tap просто перестают двигать элемент.
 */
export function useInteraction(preset = hoverLift) {
  const shouldReduce = useReducedMotion()
  return shouldReduce ? {} : preset
}
