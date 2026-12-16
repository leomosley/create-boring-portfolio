import { jsonSchema } from "../src/config.ts"

await Bun.write("dist/schema.json", JSON.stringify(jsonSchema(), null, 2))
