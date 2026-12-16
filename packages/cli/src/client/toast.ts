import { h } from "./dom.ts"
import { layer } from "./shell.ts"

export const toast = (message: string, kind: "error" | "info" = "error") => {
  layer.querySelector(".toast")?.remove()
  const el = h("div", { class: `panel toast ${kind}`, role: "status" }, message)
  layer.append(el)
  setTimeout(() => el.remove(), kind === "error" ? 6000 : 2500)
}
