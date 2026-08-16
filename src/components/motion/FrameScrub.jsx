import { useEffect, useRef, useState } from "react"
import { useMotionValue, useScroll, useTransform, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * ============================================================================
 * СКРОЛЛ-СКРАБ КАДРОВОЙ ПОСЛЕДОВАТЕЛЬНОСТИ
 * ============================================================================
 *
 * Секция закрепляется на весь экран, а прокрутка внутри неё перематывает
 * кадры исходного видео, нарисованные на <canvas>.
 *
 * Основа — компонент Scroll-Linked Video Scrubber с 21st.dev (pulkitxm).
 * От оригинала осталась схема «высокая обёртка + sticky-слой + прогресс
 * из getBoundingClientRect», всё остальное переписано, и вот почему.
 *
 * ПОЧЕМУ НЕ <video>, КАК В ОРИГИНАЛЕ.
 * Оригинал крутит video.currentTime. На исходном mp4 этой ниши так нельзя:
 * у него редкие опорные кадры, и замеренная в браузере перемотка стоит
 * 55 мс по медиане и 141 мс на p90 (замер — 30 случайных перемоток по
 * полностью буферизованному файлу). Это 7–18 кадров в секунду вместо 60:
 * скраб дёргается ровно в тот момент, когда на него смотрят. Последовательность
 * заранее загруженных картинок рисуется за один кадр отрисовки.
 *
 * ЦЕНА РЕШЕНИЯ. 48 кадров webp по 960px — это ~1,3 МБ. Дороже, чем mp4
 * (1,05 МБ), но предсказуемо: картинки грузятся параллельно и не требуют
 * декодера видео. Кадр 0 грузится отдельно и первым — он же LCP.
 *
 * ДОСТУПНОСТЬ. При prefers-reduced-motion скраб не «замедляется», а исчезает:
 * остаётся один статичный кадр и обычная высота в экран. Закрепление секции
 * само по себе движение — человеку, попросившему его убрать, оно и мешает.
 */

/**
 * Рисует картинку по принципу object-fit: cover.
 *
 * imageSmoothingQuality по умолчанию «low» — это билинейная фильтрация.
 * Кадр здесь почти всегда растягивается (1280px исходника на экран шире
 * полутора тысяч), и на билинейной интерполяции края лепестков заметно
 * мылит. «high» включает более качественный фильтр; на одном кадре
 * в кадровом бюджете это ничего не стоит.
 */
function drawCover(ctx, img, cw, ch, zoom = 1) {
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * zoom
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h)
}

export function FrameScrub({
  id,
  frames,
  /** Высота обёртки. Чем больше, тем медленнее перематывается цветок. */
  height = "320vh",
  /** Лёгкий наезд камеры поверх собственного движения кадра. */
  zoomTo = 1.06,
  className,
  canvasClassName,
  alt,
  children,
}) {
  const reduced = useReducedMotion()
  const wrapperRef = useRef(null)
  const canvasRef = useRef(null)
  const imagesRef = useRef([])
  const [ready, setReady] = useState(false)

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end end"],
  })

  /* При reduced motion прогресс никуда не едет: оверлей получает статичный
     ноль и сам решает показать всё сразу. */
  const still = useMotionValue(0)
  const progress = reduced ? still : scrollYProgress

  const zoom = useTransform(progress, [0, 1], [1, zoomTo])

  /* --- Загрузка кадров -------------------------------------------------- */
  useEffect(() => {
    let cancelled = false
    const images = frames.map(() => null)
    imagesRef.current = images

    const load = (i) =>
      new Promise((resolve) => {
        const img = new Image()
        img.decoding = "async"
        img.onload = () => {
          if (!cancelled) images[i] = img
          resolve()
        }
        img.onerror = resolve
        img.src = frames[i]
      })

    /* Первый кадр отдельно и первым: он виден до того, как приедут остальные,
       и именно он попадает в LCP. */
    load(0).then(() => {
      if (cancelled) return
      setReady(true)
      if (reduced) return
      for (let i = 1; i < frames.length; i += 1) load(i)
    })

    return () => {
      cancelled = true
    }
  }, [frames, reduced])

  /* --- Отрисовка -------------------------------------------------------- */
  useEffect(() => {
    if (!ready) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: false })

    let raf = 0
    let lastKey = ""

    const pickFrame = (p) => {
      const images = imagesRef.current
      const exact = Math.min(images.length - 1, Math.max(0, Math.round(p * (images.length - 1))))
      if (images[exact]) return exact
      /* Кадр ещё не приехал — ищем ближайший загруженный, чтобы полотно
         не мигало пустотой на медленной сети. */
      for (let d = 1; d < images.length; d += 1) {
        if (images[exact - d]) return exact - d
        if (images[exact + d]) return exact + d
      }
      return -1
    }

    const render = () => {
      raf = 0
      const p = progress.get()
      const z = zoom.get()
      const index = pickFrame(p)
      if (index < 0) return

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const cw = Math.round(canvas.clientWidth * dpr)
      const ch = Math.round(canvas.clientHeight * dpr)
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw
        canvas.height = ch
        lastKey = ""
      }

      /* Перерисовываем только когда что-то реально изменилось: скролл шлёт
         события чаще, чем меняется кадр. */
      const key = `${index}|${z.toFixed(3)}|${cw}x${ch}`
      if (key === lastKey) return
      lastKey = key

      drawCover(ctx, imagesRef.current[index], cw, ch, z)
    }

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(render)
    }

    schedule()
    const stopProgress = progress.on("change", schedule)
    const stopZoom = zoom.on("change", schedule)
    window.addEventListener("resize", schedule)

    /* Кадры догружаются после первой отрисовки — подталкиваем полотно,
       чтобы оно заменило приблизительный кадр точным. */
    const settle = setInterval(() => {
      lastKey = ""
      schedule()
    }, 400)
    const stopSettle = setTimeout(() => clearInterval(settle), 8000)

    return () => {
      stopProgress()
      stopZoom()
      window.removeEventListener("resize", schedule)
      clearInterval(settle)
      clearTimeout(stopSettle)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [ready, progress, zoom])

  return (
    <div
      id={id}
      ref={wrapperRef}
      className={cn("relative w-full", className)}
      style={{ height: reduced ? "100vh" : height }}
    >
      {/* Подложка тёмная, а не белая: пока едет первый кадр, тёмный экран
          читается как «сейчас будет фотография», а белый — как поломка. */}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-scrim">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={cn("block h-full w-full", canvasClassName)}
        />
        {/* Полотно для скринридера — пустое место. Подпись отдаём текстом. */}
        <span className="sr-only">{alt}</span>

        {typeof children === "function" ? children({ progress, reduced }) : children}
      </div>
    </div>
  )
}

export default FrameScrub
