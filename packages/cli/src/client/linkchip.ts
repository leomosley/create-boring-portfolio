import { selectAll } from "./caret.ts"
import { h } from "./dom.ts"
import { layer } from "./shell.ts"

const bare = (href: string) => href.replace(/^https?:\/\//, "")

const unwrap = (anchor: HTMLAnchorElement) => anchor.replaceWith(...Array.from(anchor.childNodes))

// Under a link in Markdown text while the caret is in it, so its URL can be typed like the text
export const linkChip = (field: HTMLElement, leave: () => void) => {
  let anchor: HTMLAnchorElement | undefined
  const value = h("span", { class: "value", contenteditable: "plaintext-only", spellcheck: "false", "data-placeholder": "example.com" })
  // Back into the text, just after the link
  const back = () => {
    if (!anchor) return
    field.focus()
    const range = document.createRange()
    range.setStartAfter(anchor)
    range.collapse(true)
    getSelection()?.removeAllRanges()
    getSelection()?.addRange(range)
  }
  const chip = h(
    "div",
    { class: "panel chip", hidden: true },
    h("span", { class: "key" }, "↗"),
    value,
    h("button", { type: "button", title: "Remove the link", onclick: () => anchor && (unwrap(anchor), hide(), field.focus()) }, "Unlink"),
  )
  value.addEventListener("input", () => anchor?.setAttribute("href", `https://${bare(value.textContent ?? "")}`))
  value.addEventListener("focusout", leave)
  value.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== "Escape") return
    event.preventDefault()
    back()
  })
  layer.append(chip)
  const hide = () => {
    anchor = undefined
    chip.hidden = true
  }
  const show = (at: HTMLAnchorElement) => {
    anchor = at
    value.textContent = bare(at.getAttribute("href") ?? "")
    const rect = at.getBoundingClientRect()
    chip.hidden = false
    chip.style.top = `${rect.bottom + 6}px`
    chip.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - chip.offsetWidth - 8))}px`
  }
  return {
    focused: () => layer.activeElement === value,
    follow: () => {
      const node = getSelection()?.focusNode
      const at = node instanceof Element ? node.closest("a") : node?.parentElement?.closest("a")
      if (at && field.contains(at)) return at !== anchor && show(at)
      if (layer.activeElement !== value) hide()
    },
    edit: (at: HTMLAnchorElement) => {
      show(at)
      value.focus()
      selectAll(value)
    },
    remove: () => chip.remove(),
  }
}
