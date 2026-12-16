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
import * as Registry from "./registry.ts"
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

const routes = (file: string): Record<string, Partial<Record<Method, Handler>>> => ({
  "/config": {
    GET: async () => ok(JSON.parse(await readFile(file, "utf8"))),
    PUT: async (req) => {
      const saved = save(await readFile(file, "utf8"), await text(req))
      if (Result.isFailure(saved)) return { status: 400, body: { error: saved.failure } }
      await writeFile(file, saved.success)
      return ok(JSON.parse(saved.success))
    },
  },
  "/schema": { GET: async () => ok(jsonSchema()) },
  // A new entry starts as the example its Item gives, e.g. a job for work
  "/examples": {
    GET: async () => {
      const items = await Effect.runPromise(Registry.items.pipe(Effect.provide(NodeServices.layer)))
      return ok(Object.fromEntries(items.flatMap((i) => (i.template === "portfolio" && Array.isArray(i.config) ? [[i.name, i.config[0]]] : []))))
    },
  },
})

// Another site open in the browser must not be able to write the Config
const sameOrigin = (req: IncomingMessage) => req.headers.origin === undefined || new URL(req.headers.origin).host === req.headers.host

const reply = (res: ServerResponse, { status, body }: { readonly status: number; readonly body: unknown }) => {
  res.statusCode = status
  res.setHeader("content-type", "application/json")
  res.end(JSON.stringify(body))
}

const handle = (file: string) => {
  const table = routes(file)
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
      server.middlewares.use(base, handle(find(server.config.root)))
    },
  },
})
