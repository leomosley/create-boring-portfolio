import { command, configKey, items } from "../lib/registry"

const rows = items
  .map((i) => `| ${i.template} | \`${i.name}\` | ${i.kind} | ${i.description} | ${configKey(i)} | ${(i.requires ?? []).join(", ") || "none"} |`)
  .join("\n")

export const agents = `# Set up a Boring Portfolio

You are an AI coding agent setting up a personal website for the user with create-boring-portfolio.
Follow these steps in order. Every prompt the CLI has can be answered with a flag, so pass all of them and nothing is asked interactively.

## 1. Gather the answers

Find what you can yourself and ask the user only for the rest:

- **GitHub username**: from \`gh api user --jq .login\` or \`git config github.user\`. Their name, bio, website and social links are read from their public GitHub profile.
- **Name**: what the site calls them.
- **Domain**: where the Portfolio will live, written without \`https://\`, e.g. \`ada.dev\`.
- **Bio**: one or two sentences. Only Markdown bold (\`**text**\`) and links (\`[text](example.com)\`) are supported.
- **By page**: a second, plain page on \`by.<domain>\` listing everything they have made. Recommended; on by default.
- **Link page**: an optional page on \`link.<domain>\` for any links they want to share, each with an optional short link and thumbnail. Off by default; add it with \`--link\`.
- **Items**: which parts to include, from the table below. If unsure, use \`blog,projects,github,rss,sitemap,opengraph\`.

## 2. Create the Portfolio

\`\`\`sh
${command} portfolio --github <username> --name "<name>" --domain <domain> --bio "<bio>" --items <items>
\`\`\`

Add \`--no-by\` to skip the By page and \`--link\` to add a Link page. Items that other Items need are added automatically.

## 3. Fill in the Config

Everything about the user lives in \`portfolio/boring-portfolio.config.json\`. Items that need data were given an example entry: replace each example with the user's real content. Write every URL without \`https://\`. The file has a JSON Schema, so your editor and the CLI will flag mistakes.

Link page links go under \`link\`: each has a \`title\` and \`url\`, an optional \`slug\` that makes \`link.<domain>/<slug>\` redirect to it, and an optional \`thumbnail\` of \`small\` or \`large\` that shows the link's preview image (or \`image\`, a URL or a file in \`link/public/\`, to choose another).

For a favicon, set \`icon\` to an image in \`portfolio/public/\` (e.g. \`/icon.png\`) or a URL. The By and Link pages load the same file from the Portfolio's domain.

Papers go under \`papers\`: each \`url\` is either a PDF in \`portfolio/public/\` (e.g. \`/papers/thesis.pdf\`) or a page such as \`arxiv.org/abs/1706.03762\`.

Sections appear in the order their files are numbered (\`20-work.astro\` before \`30-projects.astro\`). To change it, list Section names under \`sections\`, e.g. \`["papers", "work"]\`: listed Sections come first and the rest follow in their usual order. Never rename a Section's file to move it.

Blog posts are Markdown files in \`portfolio/blog/\` with \`title\`, \`date\` and \`description\` front matter.

## 4. Check it

\`\`\`sh
cd portfolio && npm run build
\`\`\`

Then \`npm run dev\` to preview it. The By page is a separate site in \`portfolio/by/\` with the same commands.

## 5. Deploy it

The Portfolio is a static Astro site: deploy the folder to any static host. On Vercel, add the \`vercel\` Item and import the repo.
The By page is a second site: deploy it from the \`by/\` folder (on Vercel, a second project with \`by\` as its root directory) and point \`by.<domain>\` at it. A Link page deploys the same way from \`link/\` on \`link.<domain>\`.

## Adding to it later

Run the CLI inside the Portfolio folder:

- More Items: \`${command} --items rss,sitemap\`
- A Link page: \`${command} --link\`
- A Space, a fun personal site on Nekoweb that shares the Portfolio's Config: \`${command} --space <name>.nekoweb.org --items friends,wordmark,background\`. Then tell the user to add a \`NEKOWEB_API_KEY\` secret to their GitHub repo so pushes deploy it.
- Items for an existing Space: \`${command} --items music-player\`

## Items

| Site | Item | Kind | What it does | Config key | Requires |
| --- | --- | --- | --- | --- | --- |
${rows}

## Rules

- Never edit files an Item added; change the Config instead.
- Never write \`https://\` in the Config.
- Do not add keys the schema does not know; the CLI refuses an invalid Config.
`

export const GET = () => new Response(agents, { headers: { "content-type": "text/markdown; charset=utf-8" } })
