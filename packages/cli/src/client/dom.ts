type Child = Node | string | false | undefined

type Props = { readonly [key: string]: string | boolean | undefined | ((event: never) => void) }

const apply = (el: Element, [key, value]: [string, Props[string]]) => {
  if (typeof value === "function") return el.addEventListener(key.slice(2).toLowerCase(), value as EventListener)
  if (typeof value === "boolean") return el.toggleAttribute(key, value)
  if (value !== undefined) el.setAttribute(key, value)
}

export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: ReadonlyArray<Child>) => {
  const el = document.createElement(tag)
  Object.entries(props).forEach((prop) => apply(el, prop))
  el.append(...children.filter((child): child is Node | string => child !== false && child !== undefined))
  return el
}
