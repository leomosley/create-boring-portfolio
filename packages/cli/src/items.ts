import { Console, Effect, Path } from "effect"
import { Prompt } from "effect/cli"
import { type Flags, InvalidInput } from "./answers.ts"
import * as Registry from "./registry.ts"
import { Sh } from "./services.ts"

const checklist = (yes: boolean, message: string, items: ReadonlyArray<Registry.Item>, selected: (i: Registry.Item) => boolean) =>
  yes || items.length === 0
    ? Effect.succeed(items.filter(selected).map((i) => i.name))
    : Prompt.run(
        Prompt.MultiSelect({
          message,
          choices: items.map((i) => ({ title: i.name, description: i.description, value: i.name, selected: selected(i) })),
        }),
      )

// Heavy Items are always offered; light ones keep their defaults unless the user customises extras.
// Items already in the Site count as picked and are never added twice.
// Items named with --items replace both checklists.
export const choose = (
  flags: Pick<Flags, "yes" | "items">,
  offered: ReadonlyArray<Registry.Item>,
  all: ReadonlyArray<Registry.Item>,
  present: ReadonlyArray<string> = [],
) =>
  Effect.gen(function* () {
    const { yes } = flags
    if (flags.items !== undefined) {
      const unknown = flags.items.filter((name) => !offered.some((i) => i.name === name) && !present.includes(name))
      if (unknown.length > 0)
        return yield* new InvalidInput({ message: `--items: unknown Items ${unknown.join(", ")}. Choose from ${offered.map((i) => i.name).join(", ")}` })
      return Registry.withRequired(all, flags.items).filter((i) => !present.includes(i.name))
    }
    const byWeight = [...offered].sort((a, b) => b.weight - a.weight)
    const picked = yield* checklist(yes, "What should it have?", byWeight.filter(Registry.heavy), (i) => i.default === true)
    const light = byWeight.filter((i) => !Registry.heavy(i))
    const fits = (i: Registry.Item) =>
      i.default === true && (i.requires ?? []).every((r) => picked.includes(r) || present.includes(r))
    const customise = light.length > 0 && !yes && (yield* Prompt.run(Prompt.Confirm({ message: "Customise extras?", initial: false })))
    const extras = customise ? yield* checklist(false, "Which extras?", light, fits) : light.filter(fits).map((i) => i.name)
    return Registry.withRequired(all, [...picked, ...extras]).filter((i) => !present.includes(i.name))
  })

// Each chosen Item that needs data gets its example entry; an Item a chosen Source fills starts empty instead
export const examples = (items: ReadonlyArray<Registry.Item>) => {
  const filled = items.filter((i) => i.kind === "Source").flatMap((i) => i.requires ?? [])
  const example = (i: Registry.Item) => (filled.includes(i.name) ? [] : i.config)
  return Object.fromEntries(items.filter((i) => i.config !== undefined).map((i) => [i.name, example(i)]))
}

export const add = (dir: string, items: ReadonlyArray<Registry.Item>) =>
  Effect.gen(function* () {
    if (items.length === 0) return
    yield* Console.log(`Adding ${items.map((i) => i.name).join(", ")}…`)
    const path = yield* Path.Path
    // Relative paths, because shadcn reads a Windows drive letter such as C: as a URL scheme
    const paths = items.map((i) => path.relative(path.resolve(dir), Registry.path(`${i.template}-${i.name}`)))
    // Naming the package explicitly stops an outer `npm create` or `npm exec` from leaking its own package in
    yield* (yield* Sh)("npx", ["--yes", "--package=shadcn@4.24.1", "--", "shadcn", "add", "--yes", ...paths], dir)
  })
