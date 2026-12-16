import { existsSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"
import type { IncomingMessage, ServerResponse } from "node:http"
import { dirname, join } from "node:path"
import { text } from "node:stream/consumers"
import type { AstroIntegration } from "astro"
import { Result } from "effect"
import { configFile } from "./config.ts"
import { save } from "./editor.ts"

export const route = "/__boring-portfolio/config"

// The Portfolio's Config, in the Site's root or, for the By and Link pages, a folder above it
const find = (dir: string): string => {
  const file = join(dir, configFile)
  if (existsSync(file)) return file
  if (dirname(dir) === dir) throw new Error(`The Editor found no ${configFile} in or above the Site`)
  return find(dirname(dir))
}

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status
  res.setHeader("content-type", "application/json")
  res.end(JSON.stringify(body))
}

// Another site open in the browser must not be able to write the Config
const sameOrigin = (req: IncomingMessage) => req.headers.origin === undefined || new URL(req.headers.origin).host === req.headers.host

const handle = (file: string) => async (req: IncomingMessage, res: ServerResponse) => {
  if (req.method === "GET") return reply(res, 200, JSON.parse(await readFile(file, "utf8")))
  if (req.method !== "PUT") return reply(res, 405, { error: "use GET or PUT" })
  if (!sameOrigin(req)) return reply(res, 403, { error: "the Config can only be written from the Site" })
  const saved = save(await readFile(file, "utf8"), await text(req))
  if (Result.isFailure(saved)) return reply(res, 400, { error: saved.failure })
  await writeFile(file, saved.success)
  return reply(res, 200, JSON.parse(saved.success))
}

// Only hooks into the dev server, so nothing reaches a build
export default (): AstroIntegration => ({
  name: "boring-portfolio-editor",
  hooks: {
    "astro:server:setup": ({ server }) => {
      server.middlewares.use(route, handle(find(server.config.root)))
    },
  },
})
