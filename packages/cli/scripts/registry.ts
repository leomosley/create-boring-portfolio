import { Glob } from "bun"
import { Schema } from "effect"
import { dir, ItemSource, Template, type Item } from "../src/registry.ts"
import pkg from "../package.json" with { type: "json" }

const root = new URL("../../../", import.meta.url).pathname
const skip = /(^|\/)(node_modules|dist|\.astro|\.turbo)\/|boring-portfolio\.config\.json$|^item\.json$|\.gitkeep$/

// A Site depends on the CLI for its Editor; in this repo that is the workspace copy, for users the version that built the Registry
const published = (content: string) => content.replace('"create-boring-portfolio": "workspace:*"', `"create-boring-portfolio": "^${pkg.version}"`)

const files = async (from: string) => {
  const paths = await Array.fromAsync(new Glob("**").scan({ cwd: from, dot: true }))
  return Promise.all(
    paths
      .filter((p) => !skip.test(p))
      .sort()
      .map(async (p) => ({ path: p, type: "registry:file", target: `~/${p}`, content: published(await Bun.file(`${from}/${p}`).text()) })),
  )
}

const write = (name: string, json: unknown) => Bun.write(`${dir}${name}.json`, JSON.stringify(json))

const index: Array<Item> = []

for (const template of Template.literals) {
  await write(template, { name: template, type: "registry:item", files: await files(`${root}templates/${template}`) })
  for (const source of (await Array.fromAsync(new Glob(`${template}/*/item.json`).scan({ cwd: `${root}registry` }))).sort()) {
    const name = source.split("/")[1]!
    const item = Schema.decodeUnknownSync(ItemSource)(await Bun.file(`${root}registry/${source}`).json())
    const { dependencies = [], devDependencies = [], envVars } = item
    index.push({ ...item, name, template })
    await write(`${template}-${name}`, {
      name: `${template}-${name}`,
      type: "registry:item",
      dependencies,
      devDependencies,
      ...(envVars && { envVars }),
      files: await files(`${root}registry/${template}/${name}`),
    })
  }
}

await write("index", index)
