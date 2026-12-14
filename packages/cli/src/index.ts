#!/usr/bin/env node
import { NodeRuntime, NodeServices } from "@effect/platform-node"
import { Effect } from "effect"
import { run } from "./cli.ts"
import { layer } from "./services.ts"

run(process.argv.slice(2)).pipe(Effect.provide(layer), Effect.provide(NodeServices.layer), NodeRuntime.runMain)
