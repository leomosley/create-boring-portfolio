// Renders ANSI text art (24-bit colour, bold and dim codes) into an element
export const ansi = (element, text) => {
  element.replaceChildren()
  let style = ""
  for (const [, code, chunk] of text.matchAll(/(?:\x1b\[([\d;]*)m)?([^\x1b]*)/g)) {
    if (code !== undefined) {
      const rgb = /38;2;(\d+);(\d+);(\d+)/.exec(code)
      if (code === "0" || code === "") style = ""
      if (rgb) style = `color: rgb(${rgb[1]} ${rgb[2]} ${rgb[3]})`
    }
    if (!chunk) continue
    const span = document.createElement("span")
    span.style.cssText = style
    span.textContent = chunk
    element.append(span)
  }
}
