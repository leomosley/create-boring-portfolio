import { Effect, FileSystem } from "effect"
import { Argument, Command, Flag } from "effect/cli"
import { configFile, create } from "./create.ts"
import { existing } from "./existing.ts"

export const command = Command.make(
  "create-boring-portfolio",
  {
    dir: Argument.String("dir").pipe(Argument.withDefault("portfolio")),
    yes: Flag.Boolean("yes").pipe(Flag.withAlias("y"), Flag.withDefault(false), Flag.withDescription("Accept every default")),
  },
  ({ dir, yes }) =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      // Inside a Portfolio the command adds to it instead of creating another
      yield* (yield* fs.exists(configFile)) ? existing(yes) : create(dir, yes)
    }),
)

export const run = Command.runWith(command, { version: "2.0.0" })
