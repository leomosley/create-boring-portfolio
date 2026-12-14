export type Post = {
  slug: string
  title: string
  date: Date
  description: string
  Content: any
}

type Markdown = { frontmatter: { title: string; date: string; description: string }; Content: any }

// Every Markdown file in blog/, newest first
export const posts: ReadonlyArray<Post> = Object.entries(import.meta.glob<Markdown>("../../blog/*.md", { eager: true }))
  .map(([file, { frontmatter, Content }]) => ({
    ...frontmatter,
    slug: file.split("/").pop()!.replace(/\.md$/, ""),
    date: new Date(frontmatter.date),
    Content,
  }))
  .sort((a, b) => b.date.getTime() - a.date.getTime())

export const day = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
