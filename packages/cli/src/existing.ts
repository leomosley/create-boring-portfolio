import { Console, Effect, FileSystem, Schema } from "effect"
import { Prompt } from "effect/cli"
import { type Flags, InvalidInput, text } from "./answers.ts"
import { Config, configFile } from "./config.ts"
import { addSite, install, linkExample, validUrl, writeConfig, writeTemplate } from "./create.ts"
import * as Items from "./items.ts"
import * as Registry from "./registry.ts"

export const readConfig = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const raw = yield* fs.readFileString(configFile)
  return yield* Effect.try({
    try: () => Schema.decodeUnknownSync(Config)(JSON.parse(raw), { onExcessProperty: "error" }),
    catch: (error) => new InvalidInput({ message: `${configFile} is invalid:\n${error}` }),
  })
})

// Splits a Template's Items into those already in the Site (their first file exists) and those offered
export const missing = (template: Registry.Template, dir: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const all = yield* Registry.items
    const present: Array<string> = []
    for (const item of all.filter((i) => i.template === template)) {
      const [first] = yield* Registry.files(`${template}-${item.name}`)
      if (first && (yield* fs.exists(`${dir}/${first.target}`))) present.push(item.name)
    }
    const offered = all.filter((i) => i.template === template && Registry.listed(i) && !present.includes(i.name))
    return { all: all.filter((i) => i.template === template), offered, present }
  })

const addItems = (config: Config, template: "portfolio" | "space", flags: Flags) =>
  Effect.gen(function* () {
    const dir = template === "space" ? "space" : "."
    const { all, offered, present } = yield* missing(template, dir)
    if (offered.length === 0) return yield* Console.log("Every Item is already added.")
    const items = yield* Items.choose(flags, offered, all, present)
    if (items.length === 0) return yield* Console.log("Nothing new to add: those Items are already in the Site.")
    const examples = Items.examples(items)
    yield* writeConfig(".", template === "space" ? { ...config, space: { ...examples, ...config.space } } : { ...examples, ...config })
    yield* Items.add(dir, items)
  })

const addSpace = (config: Config, flags: Flags) =>
  Effect.gen(function* () {
    const login = config.links.find((link) => link.startsWith("github.com/"))?.split("/")[1] ?? "you"
    const domain = yield* text(flags.yes, {
      message: "Space domain?",
      initial: `${login}.nekoweb.org`,
      given: flags.space,
      flag: "space",
      validate: validUrl,
    })
    const { all, offered } = yield* missing("space", "space")
    const items = yield* Items.choose(flags, offered, all)
    yield* writeTemplate("space", ".")
    yield* writeConfig(".", { ...config, space: { domain, ...Items.examples(items) } })
    yield* Items.add("space", items)
    yield* Console.log(
      `\nYour Space is in space/. Add a NEKOWEB_API_KEY secret to your GitHub repo so pushes deploy it to ${domain}.`,
    )
  })

const addLink = (config: Config) =>
  Effect.gen(function* () {
    yield* writeConfig(".", { ...config, link: linkExample(config.domain) })
    yield* addSite("link", "link")
    yield* Console.log(`\nYour link page is in link/. Deploy that folder as its own site on link.${config.domain}.`)
  })

// With flags the action is implied: --link adds a link page, --space adds a Space, --items naming Space Items adds to the Space
const implied = (config: Config, flags: Flags, all: ReadonlyArray<Registry.Item>) => {
  if (flags.link) return () => addLink(config)
  if (flags.space !== undefined) return () => addSpace(config, flags)
  const space = flags.items?.every((name) => all.some((i) => i.template === "space" && i.name === name))
  if (config.space && flags.items?.length && space) return () => addItems(config, "space", flags)
  if (flags.yes || flags.items !== undefined) return () => addItems(config, "portfolio", flags)
  return undefined
}

// Run inside a Portfolio: add Items to it or its Space, or add a Space if there is none
export const existing = (flags: Flags) =>
  Effect.gen(function* () {
    const config = yield* readConfig
    if (flags.space !== undefined && config.space) return yield* new InvalidInput({ message: "--space: this Portfolio already has a Space" })
    if (flags.link && config.link) return yield* new InvalidInput({ message: "--link: this Portfolio already has a link page" })
    const space = config.space
      ? [
          { title: "Add Items to the Portfolio", value: () => addItems(config, "portfolio", flags) },
          { title: "Add Items to the Space", value: () => addItems(config, "space", flags) },
        ]
      : [
          { title: "Add Items", value: () => addItems(config, "portfolio", flags) },
          { title: "Add a Space", value: () => addSpace(config, flags) },
        ]
    const choices = config.link ? space : [...space, { title: "Add a link page", value: () => addLink(config) }]
    const action =
      implied(config, flags, yield* Registry.items) ?? (yield* Prompt.run(Prompt.Select({ message: "What next?", choices })))
    yield* action()
    yield* install(".")
  })
