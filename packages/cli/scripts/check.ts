// Seam 2: create each Template, add every one of its Items with the real shadcn, then build the Site
import { $ } from "bun"
import { mkdtemp, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { NodeServices } from "@effect/platform-node"
import { Effect } from "effect"
import { linkExample, writeConfig, writeTemplate } from "../src/create.ts"
import * as Items from "../src/items.ts"
import * as Registry from "../src/registry.ts"
import { base } from "../src/route.ts"
import { layer } from "../src/services.ts"

const run = <A, E>(effect: Effect.Effect<A, E, any>) =>
  Effect.runPromise(effect.pipe(Effect.provide(layer), Effect.provide(NodeServices.layer)) as Effect.Effect<A, E>)

const all = await run(Registry.items)
const of = (template: Registry.Template) => all.filter((i) => i.template === template)
const shadcn = (dir: string, template: Registry.Template) => run(Items.add(dir, of(template)))

// Sites depend on the published CLI for their Editor, so this swaps in the one being checked
const install = async (site: string) => {
  await $`bun install`.cwd(site).quiet()
  await rm(`${site}/node_modules/create-boring-portfolio`, { recursive: true })
  await symlink(new URL("..", import.meta.url).pathname, `${site}/node_modules/create-boring-portfolio`, "dir")
}

const freePort = () => {
  const server = Bun.serve({ port: 0, fetch: () => new Response() })
  const { port } = server
  server.stop(true)
  return port
}

// Edits the Config through a Site's dev server and checks it lands in the file
const edit = async (site: string, config: string) => {
  const port = freePort()
  const server = Bun.spawn(["bunx", "astro", "dev", "--port", `${port}`], { cwd: site, stdout: "ignore", stderr: "ignore" })
  try {
    const url = `http://localhost:${port}${base}/config`
    const ready = async (tries: number): Promise<void> => {
      if (tries === 0) throw new Error(`${site}: the dev server never answered`)
      if (!(await fetch(url).then((r) => r.ok).catch(() => false))) return Bun.sleep(500).then(() => ready(tries - 1))
    }
    await ready(60)
    const before = await fetch(url).then((r) => r.json())
    const bad = await fetch(url, { method: "PUT", body: JSON.stringify({ ...before, domain: "https://ada.dev" }) })
    if (bad.status !== 400) throw new Error(`${site}: an invalid Config was not rejected`)
    const good = await fetch(url, { method: "PUT", body: JSON.stringify({ ...before, name: "Edited" }) })
    if (!good.ok || (await Bun.file(config).json()).name !== "Edited") throw new Error(`${site}: the edit did not reach ${config}`)
    await fetch(url, { method: "PUT", body: JSON.stringify(before) })
  } finally {
    server.kill()
    await server.exited
  }
}

// Neither the Editor's routes nor the marks Sites put on what they show reach a build
const noEditor = async (site: string) => {
  for (const trace of [base, "data-bp-"])
    if ((await $`grep -rl ${trace} dist`.cwd(site).nothrow().quiet()).exitCode === 0) throw new Error(`${site}: ${trace} reached the build`)
}

const dir = await mkdtemp(`${tmpdir()}/boring-portfolio-check-`)
console.log(`Checking Templates in ${dir}`)

await run(writeTemplate("portfolio", dir))
await run(writeTemplate("by", `${dir}/by`))
await run(writeTemplate("link", `${dir}/link`))
await run(writeTemplate("space", dir))
await run(
  writeConfig(dir, {
    domain: "example.dev",
    name: "Ada",
    bio: "Engineer @ [Example](example.com), building **things**.",
    links: ["github.com/leomosley", "x.com/example"],
    icon: "/icon.png",
    ...Items.examples(of("portfolio")),
    sections: ["projects", "work"],
    by: ["one.example.dev"],
    link: [...linkExample("example.dev"), { title: "GitHub", url: "github.com/leomosley", thumbnail: "small" }],
    space: { domain: "ada.nekoweb.org", ...Items.examples(of("space")) },
  }),
)

console.log("portfolio: install, add every Item, edit, check and build")
await install(dir)
await shadcn(dir, "portfolio")
await edit(dir, `${dir}/boring-portfolio.config.json`)
await $`bunx astro check`.cwd(dir)
await $`bunx astro build`.cwd(dir).quiet()
await noEditor(dir)
const html = await Bun.file(`${dir}/dist/index.html`).text()
const at = (heading: string) => html.search(new RegExp(`<h2[^>]*>${heading}</h2>`))
if (at("Projects") === -1 || at("Projects") > at("Work")) throw new Error("sections did not put Projects above Work")

console.log("by: install, edit and build")
await install(`${dir}/by`)
await edit(`${dir}/by`, `${dir}/boring-portfolio.config.json`)
await $`bunx astro build`.cwd(`${dir}/by`).quiet()
await noEditor(`${dir}/by`)

console.log("link: install, check and build")
await install(`${dir}/link`)
await $`bunx astro check`.cwd(`${dir}/link`)
await $`bunx astro build`.cwd(`${dir}/link`).quiet()
await noEditor(`${dir}/link`)

console.log("space: add every Item, build and check every script parses")
await shadcn(`${dir}/space`, "space")
await $`node build.js`.cwd(`${dir}/space`)
for (const file of (await $`find . -name "*.js" -not -path "./node_modules/*"`.cwd(`${dir}/space`).text()).split("\n").filter(Boolean))
  await $`node --check ${file}`.cwd(`${dir}/space`)

await $`rm -rf ${dir}`
console.log("Every Template builds with all of its Items")
