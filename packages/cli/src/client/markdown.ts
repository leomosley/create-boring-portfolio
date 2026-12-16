// The parts of a DOM node the serializer reads, so it runs without a browser in tests
export type MarkupNode = {
  readonly nodeType: number
  readonly nodeName: string
  readonly textContent: string | null
  readonly childNodes: ArrayLike<MarkupNode>
  readonly getAttribute?: (name: string) => string | null
}

const TEXT = 3

const inner = (node: MarkupNode): string => Array.from(node.childNodes).map(serialize).join("")

// A URL is written without https://, like every other URL in the Config
const bare = (href: string) => href.replace(/^https:\/\//, "")

const wrap = (text: string, before: string, after: string) => {
  const [, lead = "", body = "", trail = ""] = /^(\s*)(.*?)(\s*)$/s.exec(text) ?? []
  return body === "" ? text : `${lead}${before}${body}${after}${trail}`
}

const serialize = (node: MarkupNode): string => {
  if (node.nodeType === TEXT) return node.textContent ?? ""
  if (node.nodeName === "BR") return " "
  if (node.nodeName === "B" || node.nodeName === "STRONG") return wrap(inner(node), "**", "**")
  if (node.nodeName === "A") return wrap(inner(node), "[", `](${bare(node.getAttribute?.("href") ?? "")})`)
  return inner(node)
}

// Bold and links, the only Markdown the Config's text supports, read back from what the page shows
export const toMarkdown = (node: MarkupNode) =>
  inner(node)
    .replace(/\*\*\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim()
