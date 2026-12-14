import { Effect, Option, Schema } from "effect"
import { Http, Sh } from "./services.ts"

const noreply = /^(?:\d+\+)?([^@]+)@users\.noreply\.github\.com$/

// The logged-in gh user, then git's github.user, then a GitHub noreply commit email
export const detect = Effect.gen(function* () {
  const sh = yield* Sh
  return yield* Effect.firstSuccessOf([
    sh("gh", ["api", "user", "--jq", ".login"]),
    sh("git", ["config", "github.user"]),
    sh("git", ["config", "user.email"]).pipe(Effect.map((email) => noreply.exec(email)?.[1] ?? "")),
  ]).pipe(
    Effect.map((login) => Option.liftPredicate(login, (l) => l.length > 0)),
    Effect.orElseSucceed(() => Option.none<string>()),
  )
})

const Profile = Schema.Struct({
  name: Schema.NullOr(Schema.String),
  bio: Schema.NullOr(Schema.String),
  blog: Schema.NullOr(Schema.String),
})

const Socials = Schema.Array(Schema.Struct({ url: Schema.String }))

export const bare = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "")

const get = <A>(schema: Schema.ConstraintDecoder<A>, url: string) =>
  Effect.flatMap(Http, (http) => http(url)).pipe(
    Effect.option,
    Effect.map(Option.flatMap(Schema.decodeUnknownOption(schema))),
  )

// Prompt defaults from a public GitHub profile; anything unavailable is left empty
export const profile = (login: string) =>
  Effect.gen(function* () {
    const api = `https://api.github.com/users/${login}`
    const [user, socials] = yield* Effect.all([get(Profile, api), get(Socials, `${api}/social_accounts`)], {
      concurrency: 2,
    })
    const found = Option.getOrUndefined(user)
    return {
      name: found?.name ?? login,
      bio: found?.bio ?? "",
      domain: found?.blog ? bare(found.blog) : "",
      links: [`github.com/${login}`, ...Option.getOrElse(socials, () => []).map((s) => bare(s.url))],
    }
  })
