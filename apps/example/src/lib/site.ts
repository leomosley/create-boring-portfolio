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

export const icon = (u: string) => Object.values(icons).find((i) => i.slug === label(u))

export const handle = config.links.find((l) => host(l) === "github.com")?.split("/")[1] ?? config.name
