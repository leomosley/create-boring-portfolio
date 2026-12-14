import type { APIContext } from "astro"

// Every static page, plus blog posts when the blog Item is present
const pages = Object.keys(import.meta.glob("./**/*.astro"))
  .filter((page) => !page.includes("[") && !page.endsWith("404.astro"))
  .map((page) => page.slice(1).replace(/(index)?\.astro$/, ""))

const blog = Object.values(import.meta.glob<{ posts: ReadonlyArray<{ slug: string }> }>("../lib/blog.ts", { eager: true }))
const posts = blog.flatMap(({ posts }) => posts.map((post) => `/blog/${post.slug}`))

export const GET = ({ site }: APIContext) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pages, ...posts]
      .map((path) => `<url><loc>${new URL(path, site)}</loc></url>`)
      .join("")}</urlset>`,
    { headers: { "content-type": "application/xml" } },
  )
