import { Data, Effect } from "effect"
import { Prompt } from "effect/cli"

export class InvalidInput extends Data.TaggedError("InvalidInput")<{ readonly message: string }> {}

// What the user already answered on the command line; anything missing is asked, or defaulted with --yes
export type Flags = {
  readonly yes: boolean
  readonly github?: string | undefined
  readonly name?: string | undefined
  readonly domain?: string | undefined
  readonly bio?: string | undefined
  readonly noBy: boolean
  readonly link: boolean
  readonly items?: ReadonlyArray<string> | undefined
  readonly space?: string | undefined
}

type Text = {
  readonly message: string
  readonly initial: string
  readonly given: string | undefined
  readonly flag: string
  readonly validate?: (value: string) => Effect.Effect<string, string>
}

export const text = (yes: boolean, { message, initial, given, flag, validate = Effect.succeed }: Text) => {
  if (given !== undefined)
    return validate(given).pipe(Effect.mapError((reason) => new InvalidInput({ message: `--${flag}: ${reason}` })))
  if (yes) return Effect.succeed(initial)
  return Prompt.run(Prompt.String({ message, default: initial, validate }))
}

export const confirm = (yes: boolean, message: string, initial: boolean) =>
  yes ? Effect.succeed(initial) : Prompt.run(Prompt.Confirm({ message, initial }))
