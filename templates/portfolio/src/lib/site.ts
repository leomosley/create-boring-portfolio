import config from "../../boring-portfolio.config.json"
import * as icons from "simple-icons"

export { config }

export const url = (u: string) => (/^https?:\/\//.test(u) ? u : `https://${u}`)

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

// The bio only supports bold and links
export const markdown = (s: string) =>
  escape(s)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\[(.+?)\]\((.+?)\)/g, (_, text, href) => `<a href="${url(href)}">${text}</a>`)

export const plain = (s: string) => s.replace(/\*\*|\[|\]\(.+?\)/g, "")

const host = (u: string) => u.replace(/^https?:\/\//, "").split("/")[0]!

export const label = (u: string) => host(u).split(".").slice(-2)[0]!

// Brands simple-icons dropped at the owner's request
const fallback: Record<string, { path: string }> = {
  linkedin: {
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
}

export const icon = (u: string): { path: string } | undefined =>
  Object.values(icons).find((i) => i.slug === label(u)) ?? fallback[label(u)]

// A path names a file in public/
const iconPath = (config as { icon?: string }).icon
export const favicon = iconPath && (iconPath.startsWith("/") ? iconPath : url(iconPath))

export const handle = config.links.find((l) => host(l) === "github.com")?.split("/")[1] ?? config.name

type Mark = {
  readonly field?: string
  readonly markdown?: boolean
  readonly list?: string
  readonly entry?: string
  readonly section?: string
}

// During dev an optional value is shown even when it is not set, so the Editor has a place to type it
export const dev = import.meta.env.DEV

// Marks what the page shows from the Config, e.g. editable({ field: "work.0.role" }), so the Editor can change it during dev; a build gets no marks
export const editable = (mark: Mark): Record<string, string> =>
  import.meta.env.DEV ? Object.fromEntries(Object.entries(mark).map(([key, value]) => [`data-bp-${key}`, String(value)])) : {}
