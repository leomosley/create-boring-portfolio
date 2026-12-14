import { Schema } from "effect"
import { Config } from "../src/config.ts"

const { schema, definitions } = Schema.toJsonSchemaDocument(Config, { onExcessProperty: "error" })

await Bun.write("dist/schema.json", JSON.stringify({ ...schema, $defs: definitions }, null, 2))
