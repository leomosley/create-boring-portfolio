import { config, plain } from "./site"

type Post = { slug: string; title: string; date: Date; description: string }

export type Card = { path: string; title: string; description: string; published?: Date }

const home: Card = { path: "/", title: config.name, description: plain(config.bio) }

// Blog cards only when the blog Item is present
const blog = Object.values(import.meta.glob<{ posts: ReadonlyArray<Post> }>("./blog.ts", { eager: true }))

export const cards: ReadonlyArray<Card> = [
  home,
  ...blog.map(() => ({ path: "/blog", title: "Blog", description: `Writing by ${config.name}` })),
  ...blog.flatMap(({ posts }) =>
    posts.map((post) => ({ path: `/blog/${post.slug}`, title: post.title, description: post.description, published: post.date })),
  ),
]

const trim = (path: string) => path.replace(/(.)\/$/, "$1")

// Pages without their own card, such as the not-found page, share the home card
export const card = (pathname: string) => cards.find((c) => c.path === trim(pathname)) ?? home

export const image = (card: Card) => `/og${card.path === "/" ? "/index" : card.path}.png`
