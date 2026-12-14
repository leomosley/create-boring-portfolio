#!/usr/bin/env node
import { NodeRuntime, NodeServices } from "@effect/platform-node"
import { Effect } from "effect"
import { run } from "./cli.ts"
import { layer } from "./services.ts"

// Errors the CLI expects are shown as one line, not a stack trace
const report = (error: { readonly message: string }) =>
  Effect.sync(() => {
    console.error(`\n✖ ${error.message}`)
    process.exitCode = 1
  })

run(process.argv.slice(2)).pipe(
  Effect.catchTags({ InvalidInput: report, ShError: report }),
  Effect.provide(layer),
  Effect.provide(NodeServices.layer),
  NodeRuntime.runMain,
)
