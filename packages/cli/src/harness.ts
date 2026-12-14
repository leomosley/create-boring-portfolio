import { Glob } from "bun"
import { dirname } from "node:path"
import { NodeServices } from "@effect/platform-node"
import { Effect, FileSystem, Layer, Terminal } from "effect"
import { TestTerminal } from "effect/testing"
import { run } from "./cli.ts"
import { Http, HttpError, Sh, ShError } from "./services.ts"

// Scripted answers: a string replaces any pre-filled default and is submitted ("" accepts the default);
// an array of keys is pressed in order
export type Answer = string | ReadonlyArray<string>

export type Fakes = {
  readonly answers?: ReadonlyArray<Answer>
  // Command line (e.g. "git config github.user") to its stdout; missing commands fail
  readonly sh?: Readonly<Record<string, string>>
  // URL to its JSON body; missing URLs fail
  readonly http?: Readonly<Record<string, unknown>>
  // Files to create before running, relative to the folder
  readonly files?: Readonly<Record<string, string>>
}

// Runs the real CLI in a fresh temporary folder with every outside dependency faked
export const cli = (args: ReadonlyArray<string>, fakes: Fakes = {}) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const cwd = yield* fs.makeTempDirectoryScoped()
    for (const [file, content] of Object.entries(fakes.files ?? {})) {
      yield* fs.makeDirectory(dirname(`${cwd}/${file}`), { recursive: true })
      yield* fs.writeFileString(`${cwd}/${file}`, content)
    }
    const terminal = yield* TestTerminal.make({ open: true })
    for (const answer of fakes.answers ?? []) {
      if (typeof answer === "string") {
        if (answer) for (let i = 0; i < 200; i++) yield* terminal.inputKey("backspace")
        yield* terminal.inputText(answer)
        yield* terminal.inputKey("enter")
      } else for (const key of answer) yield* terminal.inputKey(key)
    }
    const calls: Array<string> = []
    const fake = Layer.mergeAll(
      Layer.succeed(Terminal.Terminal, terminal),
      Layer.succeed(Sh, (command, args, dir) => {
        const line = [command, ...args].join(" ")
        calls.push(dir ? `${line} @ ${dir.replace(cwd, ".")}` : line)
        const out = fakes.sh?.[line]
        return out === undefined && !/install|shadcn/.test(line)
          ? Effect.fail(new ShError({ command: line, cause: "faked failure" }))
          : Effect.succeed(out ?? "")
      }),
      Layer.succeed(Http, (url) =>
        url in (fakes.http ?? {}) ? Effect.succeed(fakes.http![url]) : Effect.fail(new HttpError({ url, cause: "faked failure" })),
      ),
    )
    const previous = { cwd: process.cwd(), agent: process.env.npm_config_user_agent }
    process.chdir(cwd)
    process.env.npm_config_user_agent = "npm/10"
    const restore = Effect.sync(() => {
      process.chdir(previous.cwd)
      // Assigning undefined to process.env would store the string "undefined"
      if (previous.agent === undefined) delete process.env.npm_config_user_agent
      else process.env.npm_config_user_agent = previous.agent
    })
    const exit = yield* run(args).pipe(Effect.provide(fake), Effect.exit, Effect.ensuring(restore))
    // Every file left behind, read before the temporary folder is removed
    const files: Record<string, string> = {}
    for (const file of yield* Effect.promise(() => Array.fromAsync(new Glob("**").scan({ cwd, dot: true }))))
      files[file] = yield* fs.readFileString(`${cwd}/${file}`)
    const json = (file: string) => (files[file] === undefined ? undefined : JSON.parse(files[file]))
    return { exit, calls, files, json, output: yield* terminal.output }
  }).pipe(Effect.scoped, Effect.provide(NodeServices.layer), Effect.runPromise)
