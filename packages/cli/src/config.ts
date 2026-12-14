import { Schema, Struct } from "effect"

// A URL written without its protocol, e.g. github.com/leomosley
export const Url = Schema.String.pipe(Schema.check(Schema.isPattern(/^(?!https?:\/\/)[^\s/]+\.[^\s]+$/u)))

const Core = {
  domain: Url,
  name: Schema.NonEmptyString,
  bio: Schema.String,
  links: Schema.Array(Url),
}

// One key per Item that needs data from the user, named after the Item
const Items = {
  work: Schema.Array(
    Schema.Struct({
      name: Schema.NonEmptyString,
      url: Url,
      role: Schema.String,
      from: Schema.String,
      to: Schema.optionalKey(Schema.String),
    }),
  ),
  projects: Schema.Array(Schema.Struct({ name: Schema.NonEmptyString, url: Url, description: Schema.String })),
  // The topic that marks a repo as a project
  github: Schema.NonEmptyString,
}

// Keys for Space Items, which live under space
const SpaceItems = {
  friends: Schema.Array(Url),
  "music-player": Schema.Array(
    Schema.Struct({ name: Schema.String, artist: Schema.String, src: Schema.String, art: Schema.optionalKey(Schema.String) }),
  ),
  r6: Schema.NonEmptyString,
}

export const Config = Schema.Struct({
  $schema: Schema.optionalKey(Schema.String),
  ...Core,
  ...Struct.map(Items, Schema.optionalKey),
  by: Schema.optionalKey(Schema.Array(Url)),
  space: Schema.optionalKey(
    Schema.Struct({
      domain: Url,
      name: Schema.optionalKey(Core.name),
      bio: Schema.optionalKey(Core.bio),
      links: Schema.optionalKey(Core.links),
      ...Struct.map(SpaceItems, Schema.optionalKey),
    }),
  ),
})

export type Config = typeof Config.Type
