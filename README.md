# create-boring-portfolio

A boring portfolio in one command: a fast, minimal personal site you grow by adding Items.

```sh
npm create boring-portfolio@latest
```

It reads your GitHub profile, asks for your name, domain and bio, and builds an Astro site. Everything about you lives in one `boring-portfolio.config.json`, checked by a schema as you type.

## What you get

- **Portfolio**: your professional site. Dark, one column, Astro.
- **By page**: a plain white page on `by.<your-domain>` listing everything you have made. On by default.
- **Link page**: an optional page on `link.<your-domain>` for the links you want to share, with thumbnails and short links like `link.<your-domain>/cv`.
- **Space**: an optional fun corner of the web on [Nekoweb](https://nekoweb.org), sharing your Portfolio's Config. Offered once you have a Portfolio.

## Editing on the page

While `bun run dev` runs, your Portfolio, By page and Link page can be edited where you see them, and every change is saved to `boring-portfolio.config.json`:

- Click any text and type. In your bio and descriptions, Cmd/Ctrl+B makes text bold and Cmd/Ctrl+K makes a link.
- Hover an entry to drag it, remove it or fill in values the page does not show, such as a link's URL. Hover a list to add an entry, or a Section to drag it.
- The Editor in the bottom right corner switches editing off, undoes the last change (Cmd/Ctrl+Z) and adds Sections and other Items from the Registry; the + on a Section's handle opens it too.

A change that would make the Config invalid is never saved, and a build has no trace of the Editor.

## Items

Pick Items when you create your Portfolio, or run the command again inside it to add more. The full list is on [create.boring-portfolio.dev](https://create.boring-portfolio.dev).

- **Portfolio**: `blog`, `projects`, `work`, `github` (fills Projects from repos with a topic), `contributions` (your GitHub contribution calendar), `rss`, `sitemap`, `opengraph`, `vercel`, `vercel-analytics`.
- **Space**: `friends`, `music-player`, `wordmark`, `background`.

## Without prompts

Every prompt has a flag:

```sh
npx create-boring-portfolio@latest portfolio \
  --github ada --name "Ada" --domain ada.dev --bio "Engineer" \
  --items blog,projects,github
```

| Flag | |
| --- | --- |
| `--yes` | Accept every default |
| `--github`, `--name`, `--domain`, `--bio` | Answer those prompts |
| `--no-by` | Skip the By page |
| `--link` | Add a Link page, at creation or inside a Portfolio |
| `--items` | Comma-separated Items, instead of the checklists |
| `--space <domain>` | Inside a Portfolio: add a Space |

Using a coding agent? Give it [agents.md](https://create.boring-portfolio.dev/agents.md).

## Developing

A bun and Turborepo monorepo:

- `packages/cli`: the CLI, built with [Effect](https://effect.website)
- `templates/`: the `portfolio`, `by`, `link` and `space` Templates
- `registry/`: every Item, built into shadcn registry items that ship inside the CLI
- `apps/web`: create.boring-portfolio.dev (boring-portfolio.dev redirects here)
- `apps/example`: example.boring-portfolio.dev, a Portfolio made by the CLI with every Item
- `apps/boring-portfolio.dev`: the Config and By page for by.boring-portfolio.dev

```sh
bun install
bun run test       # CLI tests
bun run typecheck
bun run check      # builds every Template with all of its Items
```

`GLOSSARY.md` defines the words used throughout and `docs/adr/` records why things are the way they are.
