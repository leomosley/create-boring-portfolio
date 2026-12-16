import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { Resvg } from "@resvg/resvg-js"
import satori from "satori"
import { cards, image, type Card } from "../../lib/og"
import { config, handle } from "../../lib/site"

export const getStaticPaths = () => cards.map((card) => ({ params: { path: image(card).slice("/og/".length, -".png".length) }, props: { card } }))

// The Layout's colours, since satori cannot read its CSS
const colour = { bg: "#0a0a0a", fg: "#e5e5e5", muted: "#a3a3a3", line: "#262626" }

// satori reads woff but not woff2, so these come from the static Fontsource packages
const file = (path: string) => readFile(createRequire(import.meta.url).resolve(path))
const fonts = Promise.all([
  file("@fontsource/manrope/files/manrope-latin-500-normal.woff").then((data) => ({ name: "Manrope", data, weight: 500 as const })),
  file("@fontsource/manrope/files/manrope-latin-700-normal.woff").then((data) => ({ name: "Manrope", data, weight: 700 as const })),
  file("@fontsource/azeret-mono/files/azeret-mono-latin-400-normal.woff").then((data) => ({ name: "Azeret Mono", data, weight: 400 as const })),
])

type Node = { type: "div"; props: { style: Record<string, unknown>; children: string | ReadonlyArray<Node> } }

const box = (style: Record<string, unknown>, ...children: ReadonlyArray<Node>): Node => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
})

const text = (style: Record<string, unknown>, children: string): Node => ({ type: "div", props: { style, children } })

const mono = { fontFamily: "Azeret Mono", fontSize: 24, color: colour.muted }

const date = (published: Date) => published.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

const render = ({ path, title, description, published }: Card) =>
  box(
    { width: 1200, height: 630, boxSizing: "border-box", flexDirection: "column", padding: 72, background: colour.bg, color: colour.fg, fontFamily: "Manrope" },
    box(
      { justifyContent: "space-between" },
      text(mono, `${config.domain}${path === "/" ? "" : path}`),
      text(mono, published ? date(published) : ""),
    ),
    box(
      { flexDirection: "column", flexGrow: 1, justifyContent: "center", gap: 24 },
      text({ fontSize: title.length > 40 ? 60 : 80, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.1, lineClamp: 3 }, title),
      text({ fontSize: 32, fontWeight: 500, color: colour.muted, lineHeight: 1.4, lineClamp: 2 }, description),
    ),
    box(
      { justifyContent: "space-between", alignItems: "center", paddingTop: 28, borderTop: `1px solid ${colour.line}` },
      text({ fontSize: 30, fontWeight: 700 }, config.name),
      text(mono, handle),
    ),
  )

export const GET = async ({ props }: { props: { card: Card } }) => {
  const svg = await satori(render(props.card) as never, { width: 1200, height: 630, fonts: await fonts })
  const png = new Resvg(svg).render().asPng()
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png" } })
}
