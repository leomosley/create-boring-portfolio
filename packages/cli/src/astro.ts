import { existsSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"
import type { IncomingMessage, ServerResponse } from "node:http"
import { dirname, join, resolve } from "node:path"
import { text } from "node:stream/consumers"
import type { AstroIntegration } from "astro"
import { NodeServices } from "@effect/platform-node"
import { Effect, Result } from "effect"
import { configFile, jsonSchema } from "./config.ts"
import { writeFiles } from "./create.ts"
import { save } from "./editor.ts"
import { missing } from "./existing.ts"
import * as Items from "./items.ts"
import * as Registry from "./registry.ts"
import { layer } from "./services.ts"
import { base } from "./route.ts"

type Method = "GET" | "PUT" | "POST"

type Handler = (req: IncomingMessage) => Promise<{ readonly status: number; readonly body: unknown }>

// The Portfolio's Config, in the Site's root or, for the By and Link pages, a folder above it
const find = (dir: string): string => {
  const file = join(dir, configFile)
  if (existsSync(file)) return file
  if (dirname(dir) === dir) throw new Error(`The Editor found no ${configFile} in or above the Site`)
  return find(dirname(dir))
}

const ok = (body: unknown) => ({ status: 200, body })

const run = <A, E>(effect: Effect.Effect<A, E, any>) =>
  Effect.runPromise(effect.pipe(Effect.provide(layer), Effect.provide(NodeServices.layer)) as Effect.Effect<A, E>)

// A file a write changes, and whether it is new, so the dev server can be told straight away
type Touched = { readonly event: "add" | "change"; readonly file: string }

type Write = (write: () => Promise<void>, touched: ReadonlyArray<Touched>) => Promise<void>

type Hot = { send: (...args: ReadonlyArray<unknown>) => void }

// The parts of Vite's dev server a quiet write needs
type Server = {
  readonly environments: { readonly [name: string]: { readonly moduleGraph: { readonly getModulesByFile: (file: string) => ReadonlySet<unknown> | undefined } } }
  readonly watcher: { readonly emit: (event: Touched["event"], file: string) => unknown }
}

const fullReload = (payload: unknown) => typeof payload === "object" && payload !== null && "type" in payload && payload.type === "full-reload"

// The page shows a save by updating itself in place, so the full reload Vite sends for the write is held back
const quietly = (server: Server, hot: Hot): Write => {
  const send = hot.send.bind(hot)
  let quietUntil = 0
  let taken: (() => void) | undefined
  hot.send = (...args) => {
    if (!fullReload(args[0]) || Date.now() > quietUntil) return send(...args)
    taken?.()
  }
  const loaded = (file: string) => Object.values(server.environments).some((environment) => (environment.moduleGraph.getModulesByFile(file)?.size ?? 0) > 0)
  // Resolves once the next render will show the write: straight away if no changed file was loaded and none is new,
  // otherwise when Vite says it has dropped the old ones, which telling its watcher directly makes take milliseconds
  return async (write, touched) => {
    await write()
    quietUntil = Date.now() + 500
    const told = touched.filter(({ event, file }) => event === "add" || loaded(file))
    if (told.length === 0) return
    const done = new Promise<void>((resolve) => {
      taken = resolve
      setTimeout(resolve, 150)
    })
    told.forEach(({ event, file }) => server.watcher.emit(event, file))
    await done
    taken = undefined
  }
}

const loudly: Write = (write) => write()

// next gets the file's text and gives the new Config as JSON text
const writeConfig = async (file: string, next: (current: string) => string, write: Write = loudly) => {
  const current = await readFile(file, "utf8")
  const saved = save(current, next(current))
  if (Result.isFailure(saved)) return saved
  await write(() => writeFile(file, saved.success), [{ event: "change", file }])
  return saved
}

// The Portfolio's Items that are not in it yet, such as Sections or an RSS feed; the By and Link pages have none
const offered = (root: string) => missing("portfolio", root).pipe(Effect.map(({ offered }) => offered))

// An Item with no npm packages to install is only files, so they are written straight from the built Registry rather than through shadcn, which takes seconds to start
const onlyFiles = (item: Registry.Item) => !item.dependencies?.length && !item.devDependencies?.length && item.envVars === undefined

// Seeds the Item's example data before its files land, so the page never renders it without data
const addItem = (file: string, root: string, name: string, quiet: Write) =>
  Effect.gen(function* () {
    const { all, present } = yield* missing("portfolio", root)
    if (!(yield* offered(root)).some((item) => item.name === name)) return { status: 400, body: { error: `${name} is not an Item that can be added` } }
    const items = Registry.withRequired(all, [name]).filter((item) => !present.includes(item.name))
    const seed = (current: string) => {
      const config = JSON.parse(current)
      return JSON.stringify({ ...config, ...Items.examples(items), ...config })
    }
    const seeded = yield* Effect.promise(() => writeConfig(file, seed, quiet))
    if (Result.isFailure(seeded)) return { status: 400, body: { error: seeded.failure } }
    const direct = items.filter(onlyFiles).map((item) => `${item.template}-${item.name}`)
    const files = (yield* Effect.forEach(direct, Registry.files)).flat().map(({ target }) => join(root, target))
    const touched = files.map((file): Touched => ({ event: existsSync(file) ? "change" : "add", file }))
    yield* Effect.promise(() => quiet(() => run(Effect.forEach(direct, (name) => writeFiles(name, root))).then(() => undefined), touched))
    yield* Items.add(root, items.filter((item) => !onlyFiles(item)))
    return ok({ added: items.map((item) => item.name) })
  })

// Adding an Item outlives the page that asked for it, since seeding its data reloads the page
type Progress = { readonly adding?: string; readonly failed?: { readonly name: string; readonly error: string } }

const routes = (file: string, root: string, quiet: Write): Record<string, Partial<Record<Method, Handler>>> => {
  let progress: Progress = {}
  const track = (name: string, adding: Promise<{ readonly status: number; readonly body: unknown }>) => {
    progress = { adding: name }
    return adding
      .then((result) => {
        progress = result.status === 200 ? {} : { failed: { name, error: (result.body as { error: string }).error } }
        return result
      })
      .catch((error: unknown) => {
        progress = { failed: { name, error: error instanceof Error ? error.message : String(error) } }
        throw error
      })
  }
  return {
    "/config": {
      GET: async () => ok(JSON.parse(await readFile(file, "utf8"))),
      PUT: async (req) => {
        const body = await text(req)
        const saved = await writeConfig(file, () => body, quiet)
        if (Result.isFailure(saved)) return { status: 400, body: { error: saved.failure } }
        return ok(JSON.parse(saved.success))
      },
    },
    "/schema": { GET: async () => ok(jsonSchema()) },
    // A new entry starts as the example its Item gives, e.g. a job for work
    "/examples": {
      GET: async () => {
        const items = await run(Registry.items)
        return ok(Object.fromEntries(items.flatMap((i) => (i.template === "portfolio" && Array.isArray(i.config) ? [[i.name, i.config[0]]] : []))))
      },
    },
    "/items": {
      GET: async () => {
        const items = dirname(file) === root ? await run(offered(root)) : []
        return ok({ offered: items.map(({ name, description, kind }) => ({ name, description, kind })), ...progress })
      },
      POST: async (req) => {
        if (progress.adding) return { status: 409, body: { error: `Still adding ${progress.adding}` } }
        const { name } = JSON.parse(await text(req))
        return track(name, run(addItem(file, root, name, quiet)))
      },
    },
  }
}

// Another site open in the browser must not be able to write the Config
const sameOrigin = (req: IncomingMessage) => req.headers.origin === undefined || new URL(req.headers.origin).host === req.headers.host

const reply = (res: ServerResponse, { status, body }: { readonly status: number; readonly body: unknown }) => {
  res.statusCode = status
  res.setHeader("content-type", "application/json")
  res.end(JSON.stringify(body))
}

const handle = (file: string, root: string, quiet: Write) => {
  const table = routes(file, root, quiet)
  return async (req: IncomingMessage, res: ServerResponse) => {
    const handler = table[(req.url ?? "").split("?")[0] ?? ""]?.[req.method as Method]
    if (handler === undefined) return reply(res, { status: 404, body: { error: `no ${req.method} ${req.url}` } })
    if (req.method !== "GET" && !sameOrigin(req)) return reply(res, { status: 403, body: { error: "the Config can only be written from the Site" } })
    return handler(req)
      .then((result) => reply(res, result))
      .catch((error: unknown) => reply(res, { status: 500, body: { error: String(error) } }))
  }
}

// Only hooks into the dev server, so nothing reaches a build
export default (): AstroIntegration => ({
  name: "boring-portfolio-editor",
  hooks: {
    "astro:config:setup": ({ command, injectScript, updateConfig }) => {
      if (command !== "dev") return
      injectScript("page", `import "create-boring-portfolio/client"`)
      // The client is already one bundled file, so Vite has nothing to optimise and no reason to reload for it
      updateConfig({ vite: { optimizeDeps: { exclude: ["create-boring-portfolio"] } } })
    },
    "astro:server:setup": ({ server }) => {
      // Vite's root uses forward slashes even on Windows, where the Config's path would not match it
      const root = resolve(server.config.root)
      server.middlewares.use(base, handle(find(root), root, quietly(server as unknown as Server, server.environments.client.hot as unknown as Hot)))
    },
  },
})
