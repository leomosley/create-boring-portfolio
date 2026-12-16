import { Idiomorph } from "idiomorph"

// Elements other code put in the page, such as the Editor itself or Astro's dev toolbar, which the server's HTML does not have
const added = (node: Node) => node instanceof Element && node.parentElement === document.body && node.localName.includes("-")

// Shows a save without reloading: the page is rendered again and only what changed is swapped in, so nothing flickers
export const refresh = async () => {
  const html = await fetch(location.href, { headers: { accept: "text/html" } }).then((res) => res.text())
  const next = new DOMParser().parseFromString(html, "text/html")
  document.title = next.title
  Idiomorph.morph(document.body, next.body, {
    morphStyle: "innerHTML",
    ignoreActive: true,
    callbacks: { beforeNodeRemoved: (node) => !added(node) },
  })
}
