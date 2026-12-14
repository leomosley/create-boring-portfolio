import { ansi } from "../lib/ansi.js"
import { card } from "../lib/card.js"

export default async (space) => {
  const stats = card("Rainbow Six rank", { right: "1.5rem", bottom: "1.5rem", maxWidth: "min(36rem, 90vw)" })
  stats.innerHTML = `<pre class="art">loading stats</pre><p><a href="https://r6fetch.cc/pc/${space.r6}">view profile</a></p>`
  const response = await fetch(`https://r6fetch.cc/pc/${space.r6}`).catch(() => undefined)
  const art = stats.querySelector(".art")
  if (response?.ok) ansi(art, await response.text())
  else art.replaceWith("stats unavailable")
}
