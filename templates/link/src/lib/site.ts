import config from "../../../boring-portfolio.config.json"
import * as icons from "simple-icons"

export { config }

export const url = (u: string) => (/^https?:\/\//.test(u) ? u : `https://${u}`)

const host = (u: string) => u.replace(/^https?:\/\//, "").split("/")[0]!

export const label = (u: string) => host(u).split(".").slice(-2)[0]!

export const icon = (u: string) => Object.values(icons).find((i) => i.slug === label(u))

const meta = /<meta[^>]+(?:property|name)=["'](?:og|twitter):image["'][^>]*>/i

// A page's preview image; a slow or unreachable page just means no thumbnail
export const preview = (page: string): Promise<string | undefined> =>
  fetch(url(page), { signal: AbortSignal.timeout(5000) })
    .then((r) => (r.ok ? r.text() : ""))
    .then((html) => html.match(meta)?.[0].match(/content=["']([^"']+)["']/)?.[1])
    .then((image) => (image ? new URL(image, url(page)).href : undefined))
    .catch(() => undefined)

export const plain = (s: string) => s.replace(/\*\*|\[|\]\(.+?\)/g, "")

// The Config's schema checks these; thumbnail is "small" or "large"
export type Link = { title: string; url: string; slug?: string; thumbnail?: string; image?: string }

export const links: ReadonlyArray<Link> = config.link ?? []
