# The Editor runs inside `astro dev` and only ever writes the Config

Running `bun dev` in a Portfolio, By page or Link page turns the page into an Editor: elements that show Config content can be edited in place, list entries and Sections can be dragged to reorder, entries can be added or removed, and a launcher in the bottom corner (or the + on a Section's handle) opens a searchable menu of the Registry's Items to add, grouped by kind.
Space is not covered, since it has no build step to hook into.

The Editor is an Astro integration exported from the CLI package as `create-boring-portfolio/astro`, so it reuses the Config schema, the built Registry and the code that adds Items, and is always the same version as the Items it offers (as in 0008).
Each Template lists it once in `integrations` and as a devDependency; it only injects its page script and its dev server routes during `astro dev`, so nothing reaches a production build.

Every change is a write to `boring-portfolio.config.json` through a dev server endpoint that validates the whole Config with the Effect schema first; an invalid Config is never written, and only the values that changed are rewritten, so the rest of the file keeps its layout and `$schema` and a diff shows only the edit.
Reordering Sections writes the `sections` key; adding an Item seeds its example Config entry and writes its files from the built Registry, or runs the same `shadcn add` as the CLI when it has npm packages to install, so 0003 still holds and an Item with nothing to install lands in milliseconds.

Sections and Templates mark what they render from the Config with `data-bp-*` attributes holding its path, such as `work.0.role`, through an `editable` helper that emits nothing outside dev.
Editing is seamless: text is typed where it is shown, Markdown included, with bold and links added by shortcut and read back as Markdown; there are no forms.
Values the page does not show as text, such as a link's URL, are typed into small chips beside the entry, and an optional value that is not set shows a placeholder to type into.
A save does not reload the page: the dev server holds back the reload Vite sends for the Editor's own write, and the page is rendered again and morphed in place, so nothing flickers and typing in another field carries on. Changes that do reload, such as adding an Item, carry the field being typed in and its caret across.
Content filled by a Source is not marked, because it does not come from the Config.

## Considered Options

- The CLI runs the dev server with the integration injected: the user's files stay untouched, but `bun dev` would not show the Editor.
- A side panel or popover forms generated from the JSON Schema: no markers needed, but editing happens beside the page rather than on it.
- Matching text on the page to Config values: no markers, but Markdown, formatted dates and repeated values make it unreliable.
