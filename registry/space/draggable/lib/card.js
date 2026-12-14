// A card fixed on the page that visitors can drag anywhere inside the window
export const card = (label, position) => {
  const element = document.createElement("section")
  element.className = "card"
  element.ariaLabel = label
  Object.assign(element.style, position)
  document.querySelector("main").append(element)
  let offset = { x: 0, y: 0 }
  element.addEventListener("pointerdown", (event) => {
    if (event.target.closest("a, button, input")) return
    const bounds = element.getBoundingClientRect()
    offset = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    element.setPointerCapture(event.pointerId)
  })
  element.addEventListener("pointermove", (event) => {
    if (!element.hasPointerCapture(event.pointerId)) return
    const x = Math.max(0, Math.min(event.clientX - offset.x, innerWidth - element.offsetWidth))
    const y = Math.max(0, Math.min(event.clientY - offset.y, innerHeight - element.offsetHeight))
    Object.assign(element.style, { left: `${x}px`, top: `${y}px`, right: "auto", bottom: "auto" })
  })
  return element
}
