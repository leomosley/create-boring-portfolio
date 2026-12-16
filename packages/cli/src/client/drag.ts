import { h } from "./dom.ts"
import { layer } from "./shell.ts"

const center = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

// Side by side, like the footer's links, rather than stacked
const horizontal = (rects: ReadonlyArray<DOMRect>) => rects.some((a, i) => rects.some((b, j) => i !== j && Math.abs(a.top - b.top) < 4))

// Where an entry dragged to the pointer would be inserted, from 0 before the first to items.length after the last
const insertion = (rects: ReadonlyArray<DOMRect>, x: number, y: number, across: boolean) => {
  const distance = (rect: DOMRect) => Math.hypot(center(rect).x - x, center(rect).y - y)
  const nearest = rects.reduce((best, rect, i) => (distance(rect) < distance(rects[best]!) ? i : best), 0)
  const at = center(rects[nearest]!)
  return nearest + ((across ? x > at.x : y > at.y) ? 1 : 0)
}

const drawLine = (line: HTMLElement, rects: ReadonlyArray<DOMRect>, index: number, across: boolean) => {
  const after = index === rects.length
  const rect = rects[after ? index - 1 : index]!
  const sides = across ? [rect.left, rect.right] : [rect.top, rect.bottom]
  const edge = sides[after ? 1 : 0]! - 1
  const style = across
    ? { left: `${edge}px`, top: `${rect.top}px`, width: "2px", height: `${rect.height}px` }
    : { left: `${rect.left}px`, top: `${edge}px`, width: `${rect.width}px`, height: "2px" }
  Object.assign(line.style, style)
}

// Drags items[from] from its handle; done gets the index it should end up at
export const drag = (event: PointerEvent, items: ReadonlyArray<HTMLElement>, from: number, done: (to: number) => void) => {
  const handle = event.currentTarget as HTMLElement
  const dragged = items[from]
  if (!dragged) return
  event.preventDefault()
  handle.setPointerCapture(event.pointerId)
  const across = horizontal(items.map((item) => item.getBoundingClientRect()))
  const line = h("div", { class: "line" })
  layer.append(line)
  dragged.style.opacity = "0.35"
  let index = from
  const move = (e: PointerEvent) => {
    if (e.clientY < 48) scrollBy(0, -12)
    if (e.clientY > innerHeight - 48) scrollBy(0, 12)
    const rects = items.map((item) => item.getBoundingClientRect())
    index = insertion(rects, e.clientX, e.clientY, across)
    drawLine(line, rects, index, across)
  }
  const finish = (drop: boolean) => {
    handle.removeEventListener("pointermove", move)
    handle.removeEventListener("pointerup", up)
    removeEventListener("keydown", escape, true)
    line.remove()
    dragged.style.opacity = ""
    const to = index > from ? index - 1 : index
    if (drop && to !== from) done(to)
  }
  const up = () => finish(true)
  const escape = (e: KeyboardEvent) => e.key === "Escape" && finish(false)
  handle.addEventListener("pointermove", move)
  handle.addEventListener("pointerup", up)
  addEventListener("keydown", escape, true)
  move(event)
}
