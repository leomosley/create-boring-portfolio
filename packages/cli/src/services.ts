import { Context, Data, Effect, Layer } from "effect"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

export class ShError extends Data.TaggedError("ShError")<{ readonly command: string; readonly cause: unknown }> {
  override get message() {
    const stderr = (this.cause as { stderr?: string })?.stderr?.trim()
    return `\`${this.command}\` failed${stderr ? `:\n${stderr}` : ""}`
  }
}

// Runs a program and returns its trimmed stdout
export class Sh extends Context.Service<
  Sh,
  (command: string, args: ReadonlyArray<string>, cwd?: string) => Effect.Effect<string, ShError>
>()("Sh") {}

export class HttpError extends Data.TaggedError("HttpError")<{ readonly url: string; readonly cause: unknown }> {
  override get message() {
    return `Could not fetch ${this.url}`
  }
}

// Fetches a URL and parses its JSON body
export class Http extends Context.Service<Http, (url: string) => Effect.Effect<unknown, HttpError>>()("Http") {}

const exec = promisify(execFile)

// Windows runs npx through cmd.exe, which splits unquoted arguments on spaces such as in C:\Users\Jane Doe
export const quote = (arg: string) => (/[\s"&|<>^()]/.test(arg) ? `"${arg.replaceAll('"', '""')}"` : arg)

const run = (command: string, args: ReadonlyArray<string>, cwd?: string) =>
  process.platform === "win32"
    ? exec([command, ...args].map(quote).join(" "), [], { cwd, shell: true })
    : exec(command, [...args], { cwd })

export const layer = Layer.mergeAll(
  Layer.succeed(Sh, (command, args, cwd) =>
    Effect.tryPromise({
      try: () => run(command, args, cwd).then((r) => r.stdout.trim()),
      catch: (cause) => new ShError({ command: [command, ...args].join(" "), cause }),
    }),
  ),
  Layer.succeed(Http, (url) =>
    Effect.tryPromise({
      try: () =>
        fetch(url, { headers: { "user-agent": "create-boring-portfolio" } }).then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(`${r.status}`)),
        ),
      catch: (cause) => new HttpError({ url, cause }),
    }),
  ),
)
