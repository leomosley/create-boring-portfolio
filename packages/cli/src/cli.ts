import { Argument, Command, Flag } from "effect/cli"
import { create } from "./create.ts"

export const command = Command.make(
  "create-boring-portfolio",
  {
    dir: Argument.String("dir").pipe(Argument.withDefault("portfolio")),
    yes: Flag.Boolean("yes").pipe(Flag.withAlias("y"), Flag.withDefault(false), Flag.withDescription("Accept every default")),
  },
  ({ dir, yes }) => create(dir, yes),
)

export const run = Command.runWith(command, { version: "2.0.0" })
