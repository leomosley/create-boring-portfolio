import rss from "@astrojs/rss"
import type { APIContext } from "astro"
import { posts } from "../lib/blog"
import { config, plain } from "../lib/site"

export const GET = (context: APIContext) =>
  rss({
    title: config.domain,
    description: plain(config.bio),
    site: context.site!,
    items: posts.map((post) => ({
      title: post.title,
      pubDate: post.date,
      description: post.description,
      link: `/blog/${post.slug}`,
    })),
  })
