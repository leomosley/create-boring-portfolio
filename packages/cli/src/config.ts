import { Schema, Struct } from "effect"

export const configFile = "boring-portfolio.config.json"

// A URL written without its protocol, e.g. github.com/leomosley
export const Url = Schema.String.pipe(Schema.check(Schema.isPattern(/^(?!https?:\/\/)[^\s/]+\.[^\s]+$/u)))

// Markdown limited to bold and links, which editors can offer a larger box for
const Markdown = Schema.String.annotate({ contentMediaType: "text/markdown" })

// A file in the Portfolio's public/ folder, e.g. /icon.png
const Path = Schema.String.pipe(Schema.check(Schema.isPattern(/^\/\S+$/u)))

const Core = {
  domain: Url,
  name: Schema.NonEmptyString,
  bio: Markdown,
  links: Schema.Array(Url),
}

// One key per Item that needs data from the user, named after the Item
const Items = {
  work: Schema.Array(
    Schema.Struct({
      name: Schema.NonEmptyString,
      url: Url,
      role: Schema.String,
      from: Schema.String,
      to: Schema.optionalKey(Schema.String),
      description: Schema.optionalKey(Markdown),
    }),
  ),
  papers: Schema.Array(
    Schema.Struct({
      title: Schema.NonEmptyString,
      // A PDF in the Portfolio's public/ folder or a page such as arXiv
      url: Schema.Union([Path, Url]),
      date: Schema.String,
      venue: Schema.optionalKey(Schema.String),
      description: Schema.optionalKey(Markdown),
    }),
  ),
  projects: Schema.Array(Schema.Struct({ name: Schema.NonEmptyString, url: Url, description: Schema.String })),
  // The topic that marks a repo as a project
  github: Schema.NonEmptyString,
}

// Keys for Space Items, which live under space
const SpaceItems = {
  friends: Schema.Array(Url),
  "music-player": Schema.Array(
    Schema.Struct({ name: Schema.String, artist: Schema.String, src: Schema.String, art: Schema.optionalKey(Schema.String) }),
  ),
}

// A link on the link page; a slug also makes link.<domain>/<slug> redirect to it
const Link = Schema.Struct({
  title: Schema.NonEmptyString,
  url: Url,
  slug: Schema.optionalKey(Schema.String.pipe(Schema.check(Schema.isPattern(/^[a-z0-9-]+$/)))),
  // A thumbnail is the link's preview image unless image names another one
  thumbnail: Schema.optionalKey(Schema.Literals(["small", "large"])),
  image: Schema.optionalKey(Schema.String),
})

const uniqueSlugs = (links: ReadonlyArray<typeof Link.Type>) => {
  const slugs = links.flatMap((link) => ("slug" in link ? [link.slug] : []))
  return new Set(slugs).size === slugs.length || "every slug must be different"
}

export const Config = Schema.Struct({
  $schema: Schema.optionalKey(Schema.String),
  ...Core,
  ...Struct.map(Items, Schema.optionalKey),
  // Section names, e.g. papers for 25-papers.astro; listed Sections come first, the rest follow in file name order
  sections: Schema.optionalKey(Schema.Array(Schema.NonEmptyString)),
  // The favicon every Site shares
  icon: Schema.optionalKey(Schema.Union([Path, Url])),
  by: Schema.optionalKey(Schema.Array(Url)),
  link: Schema.optionalKey(Schema.Array(Link).pipe(Schema.check(Schema.makeFilter(uniqueSlugs)))),
  space: Schema.optionalKey(
    Schema.Struct({
      domain: Url,
      name: Schema.optionalKey(Core.name),
      bio: Schema.optionalKey(Core.bio),
      links: Schema.optionalKey(Core.links),
      ...Struct.map(SpaceItems, Schema.optionalKey),
    }),
  ),
})

export type Config = typeof Config.Type

// The JSON Schema editors check the Config against
export const jsonSchema = () => {
  const { schema, definitions } = Schema.toJsonSchemaDocument(Config, { onExcessProperty: "error" })
  return { ...schema, $defs: definitions }
}
