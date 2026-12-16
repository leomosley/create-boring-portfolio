// The part of idiomorph the Editor uses; the package ships no types
declare module "idiomorph" {
  type Config = {
    readonly morphStyle?: "innerHTML" | "outerHTML"
    readonly ignoreActive?: boolean
    readonly callbacks?: {
      readonly beforeNodeRemoved?: (node: Node) => boolean
      readonly beforeNodeAdded?: (node: Node) => boolean
    }
  }
  export const Idiomorph: { readonly morph: (old: Element, next: Element | string, config?: Config) => unknown }
}
