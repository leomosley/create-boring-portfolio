import { Effect, FileSystem, Option } from "effect"
import { Argument, Command, Flag } from "effect/cli"
import { configFile } from "./config.ts"
import { agents, create } from "./create.ts"
import { existing } from "./existing.ts"
import pkg from "../package.json" with { type: "json" }

const text = (name: string, description: string) =>
  Flag.String(name).pipe(Flag.withDescription(description), Flag.optional, Flag.map(Option.getOrUndefined))

export const command = Command.make(
  "create-boring-portfolio",
  {
    dir: Argument.String("dir").pipe(Argument.withDescription("Folder to create the Portfolio in"), Argument.withDefault("portfolio")),
    yes: Flag.Boolean("yes").pipe(Flag.withAlias("y"), Flag.withDefault(false), Flag.withDescription("Accept every default")),
    github: text("github", "GitHub username, instead of detecting it"),
    name: text("name", "Your name"),
    domain: text("domain", "Your Portfolio's domain, without https://"),
    bio: text("bio", "Your bio; Markdown bold and links only"),
    noBy: Flag.Boolean("no-by").pipe(Flag.withDefault(false), Flag.withDescription("Do not add a By page")),
    link: Flag.Boolean("link").pipe(Flag.withDefault(false), Flag.withDescription("Add a link page on link.<domain>")),
    items: text("items", "Comma-separated Items to add, instead of the checklists").pipe(
      Flag.map((items) => items?.split(",").map((item) => item.trim()).filter(Boolean)),
    ),
    space: text("space", "Inside a Portfolio: add a Space with this domain"),
  },
  ({ dir, ...flags }) =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      // Inside a Portfolio the command adds to it instead of creating another
      yield* (yield* fs.exists(configFile)) ? existing(flags) : create(dir, flags)
    }),
)

export const run = Command.runWith(
  command.pipe(
    Command.withDescription(`Create a Portfolio, or run inside one to add Items, a link page or a Space. Every prompt has a flag. ${agents}`),
  ),
  { version: pkg.version },
)
