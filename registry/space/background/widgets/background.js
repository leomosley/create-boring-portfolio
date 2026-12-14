// A full-page field of characters drifting like slow waves, drawn behind everything else
export default () => {
  const pre = document.createElement("pre")
  pre.className = "background"
  pre.ariaHidden = "true"
  document.body.prepend(pre)
  const glyphs = " .:-=+*#"
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches

  const draw = (time) => {
    const columns = Math.ceil(innerWidth / 9)
    const rows = Math.ceil(innerHeight / 18)
    let out = ""
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const wave = Math.sin(x / 9 + time / 2400) + Math.sin(y / 5 - time / 3100) + Math.sin((x + y) / 14)
        out += glyphs[Math.floor(((wave + 3) / 6) * (glyphs.length - 1))]
      }
      out += "\n"
    }
    pre.textContent = out
    if (!still) setTimeout(() => requestAnimationFrame(draw), 120)
  }
  draw(0)
}
