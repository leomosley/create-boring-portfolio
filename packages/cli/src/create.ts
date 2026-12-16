import { Console, Effect, FileSystem, Option, Path, Schema } from "effect"
import { confirm, type Flags, InvalidInput, text } from "./answers.ts"
import { Config, configFile, Url } from "./config.ts"
import { detect, profile } from "./github.ts"
import * as Items from "./items.ts"
import * as Registry from "./registry.ts"
import { Sh } from "./services.ts"

export const agents = "Using a coding agent? Give it https://create.boring-portfolio.dev/agents.md"
const schemaUrl = "https://create.boring-portfolio.dev/schema.json"

// Writes the files of a Template or Item in the built Registry into a folder, e.g. portfolio or portfolio-work
export const writeFiles = (name: string, dir: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const path = yield* Path.Path
    for (const file of yield* Registry.files(name)) {
      const to = path.join(dir, file.target)
      yield* fs.makeDirectory(path.dirname(to), { recursive: true })
      yield* fs.writeFileString(to, file.content)
    }
  })

// shadcn cannot create a Site in an empty folder, so a Template's files are written directly
export const writeTemplate = (template: Registry.Template, dir: string) => writeFiles(template, dir)

export const writeConfig = (dir: string, config: unknown) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const valid = yield* Effect.try({
      try: () => Schema.decodeUnknownSync(Config)(config, { onExcessProperty: "error" }),
      catch: (error) => new InvalidInput({ message: `The Config would be invalid:\n${error}` }),
    })
    yield* fs.writeFileString(`${dir}/${configFile}`, `${JSON.stringify({ $schema: schemaUrl, ...valid }, null, 2)}\n`)
  })

export const packageManager = () => (process.env.npm_config_user_agent || "npm").split("/")[0]!

export const install = (dir: string) =>
  Effect.gen(function* () {
    yield* Console.log("Installing dependencies…")
    yield* (yield* Sh)(packageManager(), ["install"], dir)
  })

// Writes a separate Site, such as the By page, into its folder inside the Portfolio
export const addSite = (template: Registry.Template, dir: string) =>
  Effect.gen(function* () {
    yield* writeTemplate(template, dir)
    yield* install(dir)
  })

// A first link on a new link page, pointing at the Portfolio with its preview image
export const linkExample = (domain: string) => [{ title: "Portfolio", url: domain, slug: "me", thumbnail: "large" }]

export const validUrl = (value: string) =>
  Schema.is(Url)(value) ? Effect.succeed(value) : Effect.fail("write it without https://, e.g. example.com")

export const create = (dir: string, flags: Flags) =>
  Effect.gen(function* () {
    const path = yield* Path.Path
    const fs = yield* FileSystem.FileSystem
    if ((yield* fs.exists(dir)) && (yield* fs.readDirectory(dir)).length > 0)
      return yield* new InvalidInput({ message: `${dir} is not empty. Choose a new folder, or run inside a Portfolio to add to it.` })
    const { yes } = flags
    const detected = flags.github ?? Option.getOrElse(yield* detect, () => "")
    const login = detected || (yield* text(yes, { message: "GitHub username?", initial: "", given: undefined, flag: "github" }))
    const github = login ? yield* profile(login) : { name: path.basename(path.resolve(dir)), bio: "", domain: "", links: [] }
    const name = yield* text(yes, { message: "Name?", initial: github.name, given: flags.name, flag: "name" })
    const domain = yield* text(yes, {
      message: "Domain?",
      initial: github.domain || "example.com",
      given: flags.domain,
      flag: "domain",
      validate: validUrl,
    })
    const bio = yield* text(yes, { message: "Bio?", initial: github.bio || "I build things.", given: flags.bio, flag: "bio" })
    const asked = yes || flags.items !== undefined
    const by = !flags.noBy && (yield* confirm(asked, `Add a By page at by.${domain}?`, true))
    const link = flags.link || (yield* confirm(asked, `Add a link page at link.${domain}?`, false))
    const all = yield* Registry.items
    const items = yield* Items.choose(flags, all.filter((i) => i.template === "portfolio" && Registry.listed(i)), all)
    yield* writeTemplate("portfolio", dir)
    yield* writeConfig(dir, {
      domain,
      name,
      bio,
      links: github.links,
      ...Items.examples(items),
      ...(by && { by: [domain] }),
      ...(link && { link: linkExample(domain) }),
    })
    yield* install(dir)
    // Sites come before Items, so a failed Item leaves a Portfolio that running inside it can finish
    if (by) yield* addSite("by", `${dir}/by`)
    if (link) yield* addSite("link", `${dir}/link`)
    yield* Items.add(dir, items)
    yield* Console.log(`\nDone. Next:\n  cd ${dir}\n  ${packageManager()} run dev\n\nEdit ${configFile} to change your Portfolio.\n${agents}`)
  })
