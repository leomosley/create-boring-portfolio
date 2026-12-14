import { Console, Effect, FileSystem, Option, Path, Schema } from "effect"
import { Prompt } from "effect/cli"
import { Config, Url } from "./config.ts"
import { detect, profile } from "./github.ts"
import * as Items from "./items.ts"
import * as Registry from "./registry.ts"
import { Sh } from "./services.ts"

export const configFile = "boring-portfolio.config.json"
const schemaUrl = "https://unpkg.com/create-boring-portfolio/dist/schema.json"

const RegistryFiles = Schema.Struct({ files: Schema.Array(Schema.Struct({ target: Schema.String, content: Schema.String })) })

// Writes a Template's files into a folder; shadcn cannot create a Site in an empty folder
export const writeTemplate = (template: Registry.Template, dir: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const path = yield* Path.Path
    const { files } = Schema.decodeUnknownSync(RegistryFiles)(JSON.parse(yield* fs.readFileString(Registry.path(template))))
    for (const file of files) {
      const to = path.join(dir, file.target.replace(/^~\//, ""))
      yield* fs.makeDirectory(path.dirname(to), { recursive: true })
      yield* fs.writeFileString(to, file.content)
    }
  })

export const writeConfig = (dir: string, config: Config) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const valid = Schema.decodeUnknownSync(Config)(config, { onExcessProperty: "error" })
    yield* fs.writeFileString(`${dir}/${configFile}`, `${JSON.stringify({ $schema: schemaUrl, ...valid }, null, 2)}\n`)
  })

const packageManager = () => (process.env.npm_config_user_agent || "npm").split("/")[0]!

export const install = (dir: string) =>
  Effect.gen(function* () {
    yield* Console.log("Installing dependencies…")
    yield* (yield* Sh)(packageManager(), ["install"], dir)
  })

const validUrl = (value: string) =>
  Schema.is(Url)(value) ? Effect.succeed(value) : Effect.fail("Write it without https://, e.g. example.com")

export const ask = (yes: boolean, message: string, initial: string, validate?: typeof validUrl) =>
  yes ? Effect.succeed(initial) : Prompt.run(Prompt.String({ message, default: initial, ...(validate && { validate }) }))

export const confirm = (yes: boolean, message: string, initial: boolean) =>
  yes ? Effect.succeed(initial) : Prompt.run(Prompt.Confirm({ message, initial }))

export const create = (dir: string, yes: boolean) =>
  Effect.gen(function* () {
    const path = yield* Path.Path
    const login = Option.getOrElse(yield* detect, () => "") || (yield* ask(yes, "GitHub username?", ""))
    const github = login ? yield* profile(login) : { name: path.basename(path.resolve(dir)), bio: "", domain: "", links: [] }
    const name = yield* ask(yes, "Name?", github.name)
    const domain = yield* ask(yes, "Domain?", github.domain || "example.com", validUrl)
    const bio = yield* ask(yes, "Bio?", github.bio || "I build things.")
    const by = yield* confirm(yes, `Add a By page at by.${domain}?`, true)
    const all = yield* Registry.items
    const items = yield* Items.choose(yes, all.filter((i) => i.template === "portfolio"), all)
    yield* writeTemplate("portfolio", dir)
    yield* writeConfig(dir, { domain, name, bio, links: github.links, ...Items.examples(items), ...(by && { by: [domain] }) })
    yield* install(dir)
    yield* Items.add(dir, items)
    if (by) {
      yield* writeTemplate("by", `${dir}/by`)
      yield* install(`${dir}/by`)
    }
    yield* Console.log(`\nDone. Next:\n  cd ${dir}\n  ${packageManager()} run dev\n\nEdit ${configFile} to change your Portfolio.`)
  })
