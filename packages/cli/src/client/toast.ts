import { h } from "./dom.ts"
import { layer } from "./shell.ts"

export const toast = (message: string, kind: "error" | "info" = "error") => {
  layer.querySelector(".toast")?.remove()
  const el = h("div", { class: `panel toast ${kind}`, role: "status" }, message)
  layer.append(el)
  // Long enough to read: errors stay longer, and every message gets time for its length
  setTimeout(() => el.remove(), Math.max(kind === "error" ? 6000 : 2500, message.length * 60))
}
