// Redraws the name as chunky pixels that shimmer, unless the visitor prefers reduced motion
export default (space) => {
  const heading = document.querySelector("[data-name]")
  const canvas = document.createElement("canvas")
  const size = 4
  const text = document.createElement("canvas").getContext("2d")
  text.font = "bold 12px monospace"
  const width = Math.ceil(text.measureText(space.name).width) + 2
  text.canvas.width = width
  text.canvas.height = 14
  text.font = "bold 12px monospace"
  text.fillText(space.name, 1, 11)
  const pixels = text.getImageData(0, 0, width, 14).data
  canvas.width = width * size
  canvas.height = 14 * size
  canvas.ariaHidden = "true"
  heading.replaceChildren(canvas, Object.assign(document.createElement("span"), { className: "sr-only", textContent: space.name }))
  const context = canvas.getContext("2d")
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches

  const draw = (time) => {
    context.clearRect(0, 0, canvas.width, canvas.height)
    for (let y = 0; y < 14; y++)
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4 + 3] < 96) continue
        const shimmer = still ? 1 : 0.65 + 0.35 * Math.sin(time / 300 + x / 3 + y / 2)
        context.fillStyle = `rgb(229 229 229 / ${shimmer})`
        context.fillRect(x * size, y * size, size - 1, size - 1)
      }
    if (!still) requestAnimationFrame(draw)
  }
  draw(0)
}
