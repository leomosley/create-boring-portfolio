import config from "../../../boring-portfolio.config.json"
import * as icons from "simple-icons"

export { config }

export const url = (u: string) => (/^https?:\/\//.test(u) ? u : `https://${u}`)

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

const meta = /<meta[^>]+(?:property|name)=["'](?:og|twitter):image["'][^>]*>/i

// A page's preview image; a slow or unreachable page just means no thumbnail
const fetchPreview = (page: string): Promise<string | undefined> =>
  fetch(url(page), { signal: AbortSignal.timeout(5000) })
    .then((r) => (r.ok ? r.text() : ""))
    .then((html) => html.match(meta)?.[0].match(/content=["']([^"']+)["']/)?.[1])
    .then((image) => (image ? new URL(image, url(page)).href : undefined))
    .catch(() => undefined)

// Kept across renders, which this module does not survive when the Config changes, so each page is fetched once per dev server or build
const previews: Map<string, Promise<string | undefined>> = ((globalThis as { linkPreviews?: Map<string, Promise<string | undefined>> }).linkPreviews ??= new Map())

export const preview = (page: string) => {
  const known = previews.get(page)
  if (known) return known
  const fetched = fetchPreview(page)
  previews.set(page, fetched)
  return fetched
}

// A path names a file in the Portfolio's public/, served from its domain
const iconPath = (config as { icon?: string }).icon
export const favicon = iconPath && url(iconPath.startsWith("/") ? `${config.domain}${iconPath}` : iconPath)

export const plain = (s: string) => s.replace(/\*\*|\[|\]\(.+?\)/g, "")

// The Config's schema checks these; thumbnail is "small" or "large"
export type Link = { title: string; url: string; slug?: string; thumbnail?: string; image?: string }

export const links: ReadonlyArray<Link> = config.link ?? []

type Mark = {
  readonly field?: string
  readonly markdown?: boolean
  readonly list?: string
  readonly entry?: string
  readonly section?: string
}

// Marks what the page shows from the Config, e.g. editable({ field: "work.0.role" }), so the Editor can change it during dev; a build gets no marks
export const editable = (mark: Mark): Record<string, string> =>
  import.meta.env.DEV ? Object.fromEntries(Object.entries(mark).map(([key, value]) => [`data-bp-${key}`, String(value)])) : {}
