#!/usr/bin/env node
import { NodeRuntime, NodeServices } from "@effect/platform-node"
import { Console, Effect } from "effect"
import { Argument, Command } from "effect/cli"

const create = Command.make(
  "create-boring-portfolio",
  { dir: Argument.String("dir").pipe(Argument.withDefault("portfolio")) },
  ({ dir }) => Console.log(`Creating portfolio in ${dir}`),
)

Command.run(create, { version: "2.0.0" }).pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain)
