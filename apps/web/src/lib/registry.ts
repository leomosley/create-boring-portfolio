import index from "create-boring-portfolio/dist/r/index.json"

export type Item = (typeof index)[number] & { requires?: ReadonlyArray<string>; config?: unknown }

// Every Item a user can pick, without the hidden helpers other Items pull in
export const items: ReadonlyArray<Item> = (index as ReadonlyArray<Item>).filter((item) => "kind" in item)

export const command = "npx create-boring-portfolio@latest"

export const configKey = (item: Item) => {
  if (!("config" in item)) return "none"
  return item.template === "space" ? `space.${item.name}` : item.name
}
