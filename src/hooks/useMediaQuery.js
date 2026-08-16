import { useEffect, useState } from "react"

/**
 * Подписка на медиазапрос.
 *
 *   const isWide = useMediaQuery("(min-width: 64rem)")
 *
 * Нужен там, где раскладка меняется не классами, а поведением: скролл-рельс
 * на широком экране и обычный список на узком — это разные компоненты, одними
 * CSS-классами их не развести.
 *
 * Начальное значение false, а не результат проверки: на первом рендере
 * совпадает с тем, что отдал бы сервер, поэтому разметка не «прыгает».
 */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const mql = window.matchMedia(query)
    setMatches(mql.matches)

    const onChange = (event) => setMatches(event.matches)
    mql.addEventListener("change", onChange)
    return () => mql.removeEventListener("change", onChange)
  }, [query])

  return matches
}
