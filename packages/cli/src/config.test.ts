import { expect, test } from "bun:test"
import { Schema } from "effect"
import { Config } from "./config.ts"

const decode = Schema.decodeUnknownExit(Config)

const config = {
  domain: "mosly.dev",
  name: "Leo",
  bio: "Software Engineer @ [Elanco](https://elanco.com).",
  links: ["github.com/leomosley", "x.com/leomosly"],
  by: ["pigeon.mosly.dev"],
  link: [{ title: "Pigeon", url: "pigeon.mosly.dev", slug: "pigeon", thumbnail: "large" }],
  space: { domain: "mosly.space" },
}

test("accepts a Portfolio with a By page, link page and Space", () => {
  expect(decode(config)._tag).toBe("Success")
})

test("rejects URLs written with a protocol", () => {
  expect(decode({ ...config, links: ["https://github.com/leomosley"] })._tag).toBe("Failure")
})

test("rejects keys no Item owns", () => {
  expect(decode({ ...config, blog: {} }, { onExcessProperty: "error" })._tag).toBe("Failure")
})

test("rejects two links with the same slug", () => {
  const link = { title: "CV", url: "mosly.dev/cv", slug: "cv" }
  expect(decode({ ...config, link: [link] })._tag).toBe("Success")
  expect(decode({ ...config, link: [link, { ...link, url: "mosly.dev/resume" }] })._tag).toBe("Failure")
})

test("accepts an icon as a public/ path or a URL, but not a relative path", () => {
  expect(decode({ ...config, icon: "/icon.png" })._tag).toBe("Success")
  expect(decode({ ...config, icon: "cdn.example.com/icon.png" })._tag).toBe("Success")
  expect(decode({ ...config, icon: "img/icon.png" })._tag).toBe("Failure")
})

test("accepts a paper as a public/ PDF or a URL, but not a relative path", () => {
  const paper = { title: "Attention Is All You Need", date: "2017" }
  expect(decode({ ...config, papers: [{ ...paper, url: "/papers/attention.pdf" }] })._tag).toBe("Success")
  expect(decode({ ...config, papers: [{ ...paper, url: "arxiv.org/abs/1706.03762" }] })._tag).toBe("Success")
  expect(decode({ ...config, papers: [{ ...paper, url: "papers/attention.pdf" }] })._tag).toBe("Failure")
})

test("accepts sections as a list of Section names", () => {
  expect(decode({ ...config, sections: ["papers", "work"] })._tag).toBe("Success")
  expect(decode({ ...config, sections: [""] })._tag).toBe("Failure")
})
