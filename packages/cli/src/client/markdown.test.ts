import { expect, test } from "bun:test"
import { type MarkupNode, toMarkdown } from "./markdown.ts"

const text = (value: string): MarkupNode => ({ nodeType: 3, nodeName: "#text", textContent: value, childNodes: [] })
const el = (name: string, children: ReadonlyArray<MarkupNode>, href?: string): MarkupNode => ({
  nodeType: 1,
  nodeName: name,
  textContent: null,
  childNodes: children,
  getAttribute: () => href ?? null,
})

test("reads bold and links back as the Config's Markdown", () => {
  const bio = el("SPAN", [
    text("Engineer @ "),
    el("A", [text("Example")], "https://example.com"),
    text(", building "),
    el("B", [text("things ")]),
    text("daily."),
  ])
  expect(toMarkdown(bio)).toBe("Engineer @ [Example](example.com), building **things** daily.")
})

test("drops empty bold and joins bold the browser split in two", () => {
  expect(toMarkdown(el("SPAN", [el("B", [text("a")]), el("B", [text("b")]), el("B", [text(" ")]), text("c")]))).toBe("**ab** c")
})
