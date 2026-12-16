import { existsSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"
import type { IncomingMessage, ServerResponse } from "node:http"
import { dirname, join } from "node:path"
import { text } from "node:stream/consumers"
import type { AstroIntegration } from "astro"
import { NodeServices } from "@effect/platform-node"
import { Effect, Result } from "effect"
import { configFile, jsonSchema } from "./config.ts"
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

// next gets the file's text and gives the new Config as JSON text
const writeConfig = async (file: string, next: (current: string) => string) => {
  const current = await readFile(file, "utf8")
  const saved = save(current, next(current))
  if (Result.isFailure(saved)) return saved
  await writeFile(file, saved.success)
  return saved
}

// The Portfolio's Sections that are not on the page yet; the By and Link pages have none
const offered = (root: string) =>
  missing("portfolio", root).pipe(Effect.map(({ offered }) => offered.filter((item) => item.kind === "Section")))

// Seeds the Section's example data before its files land, so the page never renders it without data
const addSection = (file: string, root: string, name: string) =>
  Effect.gen(function* () {
    const { all, present } = yield* missing("portfolio", root)
    if (!(yield* offered(root)).some((item) => item.name === name)) return { status: 400, body: { error: `${name} is not a Section that can be added` } }
    const items = Registry.withRequired(all, [name]).filter((item) => !present.includes(item.name))
    const seeded = yield* Effect.promise(() => writeConfig(file, (current) => {
        const config = JSON.parse(current)
        return JSON.stringify({ ...config, ...Items.examples(items), ...config })
      }))
    if (Result.isFailure(seeded)) return { status: 400, body: { error: seeded.failure } }
    yield* Items.add(root, items)
    return ok({ added: items.map((item) => item.name) })
  })

// Adding a Section outlives the page that asked for it, since seeding its data reloads the page
type Progress = { readonly adding?: string; readonly failed?: { readonly name: string; readonly error: string } }

const routes = (file: string, root: string): Record<string, Partial<Record<Method, Handler>>> => {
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
        const saved = await writeConfig(file, () => body)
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
    "/sections": {
      GET: async () => {
        const sections = dirname(file) === root ? await run(offered(root)) : []
        return ok({ offered: sections.map(({ name, description }) => ({ name, description })), ...progress })
      },
      POST: async (req) => {
        if (progress.adding) return { status: 409, body: { error: `Still adding ${progress.adding}` } }
        const { name } = JSON.parse(await text(req))
        return track(name, run(addSection(file, root, name)))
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

const handle = (file: string, root: string) => {
  const table = routes(file, root)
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
      const root = server.config.root.replace(/\/$/, "")
      server.middlewares.use(base, handle(find(root), root))
    },
  },
})
