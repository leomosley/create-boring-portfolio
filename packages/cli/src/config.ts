import { Schema } from "effect"

// A URL written without its protocol, e.g. github.com/leomosley
export const Url = Schema.String.pipe(Schema.check(Schema.isPattern(/^(?!https?:\/\/)[^\s/]+\.[^\s]+$/u)))

const Core = {
  domain: Url,
  name: Schema.NonEmptyString,
  bio: Schema.String,
  links: Schema.Array(Url),
}

export const Config = Schema.Struct({
  $schema: Schema.optionalKey(Schema.String),
  ...Core,
  by: Schema.optionalKey(Schema.Array(Url)),
  space: Schema.optionalKey(
    Schema.Struct({
      domain: Url,
      name: Schema.optionalKey(Core.name),
      bio: Schema.optionalKey(Core.bio),
      links: Schema.optionalKey(Core.links),
    }),
  ),
})

export type Config = typeof Config.Type
