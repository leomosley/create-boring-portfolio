import { applyEdits, type Edit, findNodeAtLocation, type FormattingOptions, type JSONPath, modify, parseTree } from "jsonc-parser/lib/esm/main.js"
import { Result, Schema } from "effect"
import { Config } from "./config.ts"
import { isRecord, type Json } from "./json.ts"

type Change =
  | { readonly kind: "set"; readonly path: JSONPath; readonly value: Json | undefined }
  | { readonly kind: "append"; readonly path: JSONPath; readonly value: Json }
  | { readonly kind: "pop"; readonly path: JSONPath }

const parse = (text: string, error: string) => Result.try({ try: (): Json => JSON.parse(text), catch: () => error })

// The smallest changes that turn before into after, so the rest of the file keeps its layout
const changes = (before: Json | undefined, after: Json | undefined, path: JSONPath = []): ReadonlyArray<Change> => {
  if (Array.isArray(before) && Array.isArray(after)) {
    const common = Math.min(before.length, after.length)
    return [
      ...after.slice(0, common).flatMap((value: Json, i) => changes(before[i], value, [...path, i])),
      ...after.slice(common).map((value: Json, i): Change => ({ kind: "append", path: [...path, common + i], value })),
      ...before.slice(common).map((): Change => ({ kind: "pop", path })),
    ]
  }
  if (isRecord(before) && isRecord(after))
    return [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap((key) => changes(before[key], after[key], [...path, key]))
  return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ kind: "set", path, value: after }]
}

// The file's own indent, e.g. two spaces or a tab, for anything new
const formatting = (text: string): FormattingOptions => {
  const indent = /^([ \t]+)"/m.exec(text)?.[1] ?? "  "
  return { insertSpaces: !indent.startsWith("\t"), tabSize: indent.length }
}

// jsonc-parser corrupts the file when it removes an array's last entry, so this removes it with the comma before it
const pop = (text: string, path: JSONPath): ReadonlyArray<Edit> => {
  const array = findNodeAtLocation(parseTree(text) ?? { type: "null", offset: 0, length: 0 }, path)
  const last = array?.children?.at(-1)
  if (array === undefined || last === undefined) throw new Error(`no entry to remove at ${path.join(".")}`)
  const previous = array.children?.at(-2)
  const from = previous ? previous.offset + previous.length : array.offset + 1
  const to = previous ? last.offset + last.length : array.offset + array.length - 1
  return [{ offset: from, length: to - from, content: "" }]
}

const edits = (text: string, formattingOptions: FormattingOptions) => ({
  set: ({ path, value }: Extract<Change, { kind: "set" }>) => modify(text, path, value, { formattingOptions }),
  append: ({ path, value }: Extract<Change, { kind: "append" }>) => modify(text, path, value, { formattingOptions, isArrayInsertion: true }),
  pop: ({ path }: Extract<Change, { kind: "pop" }>) => pop(text, path),
})

const apply = (formattingOptions: FormattingOptions) => (text: string, change: Change) => {
  const edit = edits(text, formattingOptions)[change.kind] as (change: Change) => ReadonlyArray<Edit>
  return applyEdits(text, [...edit(change)])
}

// An edit never drops the file's $schema, which gives editors their checking
const keepSchema = (before: Json, after: Json) =>
  isRecord(before) && isRecord(after) && "$schema" in before ? { $schema: before.$schema, ...after } : after

const capital = (text: string) => `${text[0]?.toUpperCase()}${text.slice(1)}`

// What the error is about, e.g. "Name", or "Link 2" for the second of the links
const subject = (message: string) => {
  const keys = [...message.matchAll(/\["([^"]+)"\]|\[(\d+)\]/g)].map(([, key, index]) => key ?? Number(index))
  const [last, before] = [keys.at(-1), keys.at(-2)]
  if (typeof last === "number") return `${capital(String(before ?? "entry").replace(/s$/, ""))} ${last + 1}`
  return capital(last ?? "the Config")
}

// The schema's errors as a sentence for whoever is typing on the page
const sentences: ReadonlyArray<readonly [RegExp, (subject: string, message: string) => string]> = [
  [/length of at least 1/, (s) => `${s} can't be empty`],
  [/https\?/, (s) => `${s} is written without https://, e.g. example.com`],
  [/\[a-z0-9-\]/, (s) => `${s} can only use a-z, 0-9 and -`],
  [/^Expected (".*?")\n/, (s, m) => `${s} must be ${/^Expected (.*?)\n/.exec(m)?.[1]?.replaceAll(" | ", " or ")}`],
  [/excess property/, (s) => `${s} is not something the Config has`],
]

export const explain = (message: string) => {
  const found = sentences.find(([pattern]) => pattern.test(message))
  return found ? found[1](subject(message), message) : capital(message.split("\n")[0] ?? message)
}

const validate = (config: Json) =>
  Schema.decodeUnknownResult(Config)(config, { onExcessProperty: "error" }).pipe(
    Result.mapError((error) => explain(error.message)),
    Result.map(() => config),
  )

// The new text of the Config file, or why the body cannot be saved
export const save = (current: string, body: string): Result.Result<string, string> =>
  Result.all([parse(current, "the Config file is not valid JSON, so fix it by hand first"), parse(body, "the body is not JSON")]).pipe(
    Result.flatMap(([before, next]) => validate(keepSchema(before, next)).pipe(Result.map((after) => ({ before, after })))),
    Result.flatMap(({ before, after }) => {
      const text = changes(before, after).reduce(apply(formatting(current)), current)
      // Never write a file that does not read back as the Config that was validated
      return parse(text, "the edit broke the file").pipe(
        Result.filterOrFail((written) => changes(written, after).length === 0, () => "the edit did not apply cleanly"),
        Result.map(() => text),
      )
    }),
  )
